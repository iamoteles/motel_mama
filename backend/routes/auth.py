from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import decode_access_token, oauth2_scheme, TokenDep
from services.auth import AuthService
from schemas.auth import Token, TokenRefresh, LoginRequest, RefreshTokenRequest, UserMeResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/auth", tags=["Autenticación"])

@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: DbSession):
    """
    Login con credenciales JSON
    
    Retorna:
    - access_token: Token de acceso (válido por 30 minutos)
    - refresh_token: Token de refresco (válido por 7 días)
    
    **Pasos:**
    1. Ejecuta este endpoint con tu email y password
    2. Guarda el `access_token` para usar en las peticiones
    3. Guarda el `refresh_token` para renovar el access_token cuando expire
    4. Haz clic en el botón "Authorize" 🔓 (arriba a la derecha)
    5. Pega SOLO el access_token (sin "Bearer")
    6. Haz clic en "Authorize" y luego "Close"
    """
    auth_service = AuthService(db)
    return auth_service.login(login_data.email, login_data.password)

@router.post("/refresh", response_model=TokenRefresh)
def refresh_token(refresh_data: RefreshTokenRequest, db: DbSession):
    """
    Refrescar el access token usando el refresh token
    
    Cuando tu access_token expire (después de 30 minutos), usa este endpoint
    para obtener un nuevo access_token sin necesidad de hacer login nuevamente.
    
    **Pasos:**
    1. Envía el refresh_token que obtuviste en el login
    2. Recibirás un nuevo access_token
    3. Usa el nuevo access_token para tus peticiones
    
    **Ejemplo:**
    ```json
    {
      "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
    ```
    
    **Nota:** El refresh_token es válido por 7 días. Después de ese tiempo,
    necesitarás hacer login nuevamente.
    """
    auth_service = AuthService(db)
    return auth_service.refresh_access_token(refresh_data.refresh_token)

@router.get("/me", response_model=UserMeResponse)
def get_current_user_with_permissions(
    token: TokenDep,
    db: DbSession
):
    """
    Obtener usuario autenticado con sus permisos.
    
    Requiere: Authorization: Bearer {access_token}
    """
    auth_service = AuthService(db)
    
    # Validar token y obtener usuario
    user = auth_service.get_current_user(token, db)
    
    # Construir respuesta con permisos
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
        "success": True,
        "user": {
            "id": user.id,
            "nombre": user.nombre,
            "email": user.email,
            "perfil": {
                "id": perfil.id,
                "nombre": perfil.nombre,
                "descripcion": perfil.descripcion
            } if perfil else None,
            "permisos": permisos
        }
    }