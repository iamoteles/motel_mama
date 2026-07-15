from schemas.perfil import PerfilResponse
from schemas.permiso import PermisoResponse
from datetime import timedelta
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from config.security import (
    verify_password, 
    create_access_token,
    create_refresh_token,
    decode_access_token,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from repositories.usuario import UsuarioRepository
from repositories.arqueo import ArqueoRepository  # 🆕
from models.usuario import UsuarioDB
from models.perfil import PerfilDB
from schemas.auth import Token, TokenRefresh
from typing import List
import json

class AuthService:
    def __init__(self, db: Session):
        self.db = db  # 🆕 se necesita para actualizar el usuario tras el login
        self.repository = UsuarioRepository(UsuarioDB, db)
        self.arqueo_repo = ArqueoRepository(db)  # 🆕
    
    def authenticate_user(self, email: str, password: str):
        user = self.repository.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        if not user.activo:
            return None
        return user
    
    def safe_json_list(value):
        """Convierte string JSON a list; si es NULL o inválido → []."""
        if not value or not isinstance(value, str):
            return []
        try:
            return json.loads(value)
        except Exception:
            return []
    
    def login(self, email: str, password: str) -> Token:
        user = self.authenticate_user(email, password)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email o contraseña incorrectos"
            )
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user.email, "user_id": user.id},
            expires_delta=access_token_expires
        )
        
        refresh_token = create_refresh_token(
            data={"sub": user.email, "user_id": user.id}
        )

        # 🆕 Guardar el arqueo activo en el momento de este login (best-effort:
        # si no hay arqueo activo configurado, no se bloquea el login por esto).
        arqueo_actual = None
        try:
            arqueo_row = self.arqueo_repo.get_current()
            if arqueo_row and arqueo_row.numero:
                arqueo_actual = int(arqueo_row.numero)
                user.ultimo_arqueo_login = arqueo_actual
                self.db.add(user)
                self.db.commit()
                self.db.refresh(user)
        except Exception as e:
            print(f"⚠️ No se pudo guardar el arqueo de login (no crítico): {e}")

        # ← Nuevo: incluir perfil y permisos
        perfil = user.perfil
        permisos = []
        if perfil:
            permisos = [
                {
                    "modulo": p.modulo,
                     "acciones": p.acciones
                }
                for p in perfil.permisos
            ]
        
        return {
            "access_token":access_token,
            "refresh_token":refresh_token,
            "token_type":"bearer",
            "user": {
                "id": user.id,
                "nombre": user.nombre,
                "email": user.email,
                "perfil": PerfilResponse.from_orm(perfil) if perfil else None,
                "permisos": permisos,
                "arqueo_login": arqueo_actual  # 🆕 se devuelve para que el frontend lo use al instante
            }
        }
    
    def refresh_access_token(self, refresh_token: str) -> TokenRefresh:
        """Generar un nuevo access token usando el refresh token"""
        credentials_exception = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido o expirado"
        )
        
        payload = decode_access_token(refresh_token)
        if payload is None:
            raise credentials_exception
        
        # Verificar que sea un refresh token
        token_type = payload.get("type")
        if token_type != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token debe ser de tipo refresh"
            )
        
        email: str = payload.get("sub")
        user_id: int = payload.get("user_id")
        
        if email is None or user_id is None:
            raise credentials_exception
        
        # Verificar que el usuario existe y está activo
        user = self.repository.get_by_email(email)
        if user is None:
            raise credentials_exception
        
        if not user.activo:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario inactivo"
            )
        
        # Crear nuevo access token
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        new_access_token = create_access_token(
            data={"sub": user.email, "user_id": user.id},
            expires_delta=access_token_expires
        )
        
        return TokenRefresh(
            access_token=new_access_token,
            token_type="bearer"
        )
    
    def get_current_user(self, token: str, db: Session):
        credentials_exception = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado"
        )
        
        payload = decode_access_token(token)
        if payload is None:
            raise credentials_exception
        
        # Verificar que sea un access token
        token_type = payload.get("type")
        if token_type != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token debe ser de tipo access"
            )
        
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        
        # ← IMPORTANTE: cargar relaciones perfil y permisos
        from sqlalchemy.orm import joinedload
        user = db.query(UsuarioDB).options(
            joinedload(UsuarioDB.perfil).joinedload(PerfilDB.permisos)
        ).filter(UsuarioDB.email == email).first()
        
        if user is None:
            raise credentials_exception
        
        if not user.activo:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario inactivo"
            )
        
        return user