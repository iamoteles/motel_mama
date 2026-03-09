"""
CRUD FastAPI + MariaDB con Arquitectura por Capas (Clean Architecture)
Python 3.14

Estructura del proyecto:
project/
├── main.py
├── config/
│   └── database.py
├── models/
│   ├── producto.py
│   └── usuario.py
├── schemas/
│   ├── producto.py
│   └── usuario.py
├── repositories/
│   ├── base.py
│   ├── producto.py
│   └── usuario.py
├── services/
│   ├── producto.py
│   └── usuario.py
└── routes/
    ├── producto.py
    └── usuario.py

Instalación: pip install fastapi uvicorn sqlalchemy pymysql cryptography python-dotenv bcrypt python-jose[cryptography] passlib[bcrypt] python-multipart
"""

# ==================== config/database.py ====================
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session

DATABASE_URL = "mysql+pymysql://root:password@localhost:3306/fastapi_db"

engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ==================== config/security.py ====================
from datetime import datetime, timedelta
from typing import Annotated
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from config.database import get_db

# Configuración de seguridad
SECRET_KEY = "tu_clave_secreta_super_segura_cambiala_en_produccion_123456"  # CAMBIAR EN PRODUCCIÓN
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

DbSession = Annotated[Session, Depends(get_db)]
TokenDep = Annotated[str, Depends(oauth2_scheme)]

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

# ==================== models/producto.py ====================
from sqlalchemy import Column, Integer, String, Float, DateTime
from datetime import datetime
from config.database import Base

class ProductoDB(Base):
    __tablename__ = "productos"
    
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False, index=True)
    descripcion = Column(String(255))
    precio = Column(Float, nullable=False)
    stock = Column(Integer, default=0)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)

# ==================== models/usuario.py ====================
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime
from config.database import Base

class UsuarioDB(Base):
    __tablename__ = "usuarios"
    
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    activo = Column(Boolean, default=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)

# ==================== schemas/producto.py ====================
from pydantic import BaseModel, Field
from datetime import datetime

class ProductoBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=100)
    descripcion: str | None = Field(None, max_length=255)
    precio: float = Field(..., gt=0)
    stock: int = Field(default=0, ge=0)

class ProductoCreate(ProductoBase):
    pass

class ProductoUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=100)
    descripcion: str | None = Field(None, max_length=255)
    precio: float | None = Field(None, gt=0)
    stock: int | None = Field(None, ge=0)

class ProductoResponse(ProductoBase):
    id: int
    fecha_creacion: datetime
    
    class Config:
        from_attributes = True

# ==================== schemas/usuario.py ====================
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime

class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    email: EmailStr

class UsuarioCreate(UsuarioBase):
    password: str = Field(..., min_length=6)

class UsuarioUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=2, max_length=100)
    email: EmailStr | None = None
    activo: bool | None = None

class UsuarioResponse(UsuarioBase):
    id: int
    activo: bool
    fecha_creacion: datetime
    
    class Config:
        from_attributes = True

# ==================== schemas/auth.py ====================
from pydantic import BaseModel, EmailStr

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: str | None = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

# ==================== repositories/base.py ====================
from typing import Generic, TypeVar, Type
from sqlalchemy.orm import Session
from config.database import Base

ModelType = TypeVar("ModelType", bound=Base)

class BaseRepository(Generic[ModelType]):
    def __init__(self, model: Type[ModelType], db: Session):
        self.model = model
        self.db = db
    
    def get_all(self, skip: int = 0, limit: int = 100):
        return self.db.query(self.model).offset(skip).limit(limit).all()
    
    def get_by_id(self, id: int):
        return self.db.query(self.model).filter(self.model.id == id).first()
    
    def create(self, obj_in: dict):
        db_obj = self.model(**obj_in)
        self.db.add(db_obj)
        self.db.commit()
        self.db.refresh(db_obj)
        return db_obj
    
    def update(self, id: int, obj_in: dict):
        db_obj = self.get_by_id(id)
        if not db_obj:
            return None
        for key, value in obj_in.items():
            setattr(db_obj, key, value)
        self.db.commit()
        self.db.refresh(db_obj)
        return db_obj
    
    def delete(self, id: int):
        db_obj = self.get_by_id(id)
        if db_obj:
            self.db.delete(db_obj)
            self.db.commit()
            return True
        return False

# ==================== repositories/producto.py ====================
from repositories.base import BaseRepository
from models.producto import ProductoDB

class ProductoRepository(BaseRepository[ProductoDB]):
    def get_by_nombre(self, nombre: str):
        return self.db.query(ProductoDB).filter(ProductoDB.nombre == nombre).first()
    
    def get_low_stock(self, threshold: int = 10):
        return self.db.query(ProductoDB).filter(ProductoDB.stock <= threshold).all()

# ==================== repositories/usuario.py ====================
from repositories.base import BaseRepository
from models.usuario import UsuarioDB

class UsuarioRepository(BaseRepository[UsuarioDB]):
    def get_by_email(self, email: str):
        return self.db.query(UsuarioDB).filter(UsuarioDB.email == email).first()
    
    def get_activos(self):
        return self.db.query(UsuarioDB).filter(UsuarioDB.activo == True).all()

# ==================== services/producto.py ====================
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.producto import ProductoRepository
from schemas.producto import ProductoCreate, ProductoUpdate
from models.producto import ProductoDB

class ProductoService:
    def __init__(self, db: Session):
        self.repository = ProductoRepository(ProductoDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        return self.repository.get_all(skip, limit)
    
    def get_by_id(self, producto_id: int):
        producto = self.repository.get_by_id(producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return producto
    
    def create(self, producto: ProductoCreate):
        return self.repository.create(producto.model_dump())
    
    def update(self, producto_id: int, producto: ProductoUpdate):
        update_data = producto.model_dump(exclude_unset=True)
        updated = self.repository.update(producto_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return updated
    
    def delete(self, producto_id: int):
        if not self.repository.delete(producto_id):
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return True
    
    def get_low_stock(self, threshold: int = 10):
        return self.repository.get_low_stock(threshold)

# ==================== services/usuario.py ====================
from fastapi import HTTPException
from sqlalchemy.orm import Session
from config.security import get_password_hash
from repositories.usuario import UsuarioRepository
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from models.usuario import UsuarioDB

class UsuarioService:
    def __init__(self, db: Session):
        self.repository = UsuarioRepository(UsuarioDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        return self.repository.get_all(skip, limit)
    
    def get_by_id(self, usuario_id: int):
        usuario = self.repository.get_by_id(usuario_id)
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return usuario
    
    def get_by_email(self, email: str):
        return self.repository.get_by_email(email)
    
    def create(self, usuario: UsuarioCreate):
        existing = self.repository.get_by_email(usuario.email)
        if existing:
            raise HTTPException(status_code=400, detail="El email ya está registrado")
        
        usuario_data = usuario.model_dump()
        password = usuario_data.pop("password")
        usuario_data["password_hash"] = get_password_hash(password)
        
        return self.repository.create(usuario_data)
    
    def update(self, usuario_id: int, usuario: UsuarioUpdate):
        if usuario.email:
            existing = self.repository.get_by_email(usuario.email)
            if existing and existing.id != usuario_id:
                raise HTTPException(status_code=400, detail="El email ya está en uso")
        
        update_data = usuario.model_dump(exclude_unset=True)
        updated = self.repository.update(usuario_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return updated
    
    def delete(self, usuario_id: int):
        if not self.repository.delete(usuario_id):
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return True

# ==================== services/auth.py ====================
from datetime import timedelta
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from config.security import (
    verify_password, 
    create_access_token, 
    decode_access_token,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from repositories.usuario import UsuarioRepository
from models.usuario import UsuarioDB
from schemas.auth import Token

class AuthService:
    def __init__(self, db: Session):
        self.repository = UsuarioRepository(UsuarioDB, db)
    
    def authenticate_user(self, email: str, password: str):
        user = self.repository.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        if not user.activo:
            return None
        return user
    
    def login(self, email: str, password: str) -> Token:
        user = self.authenticate_user(email, password)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email o contraseña incorrectos",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user.email, "user_id": user.id},
            expires_delta=access_token_expires
        )
        
        return Token(access_token=access_token, token_type="bearer")
    
    def get_current_user(self, token: str, db: Session):
        credentials_exception = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No se pudo validar las credenciales",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
        payload = decode_access_token(token)
        if payload is None:
            raise credentials_exception
        
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        
        user = self.repository.get_by_email(email)
        if user is None:
            raise credentials_exception
        
        if not user.activo:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario inactivo"
            )
        
        return user

# ==================== routes/producto.py ====================
from typing import Annotated
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.producto import ProductoService
from services.auth import AuthService
from schemas.producto import ProductoCreate, ProductoUpdate, ProductoResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/productos", tags=["Productos"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=ProductoResponse, status_code=201)
def crear_producto(producto: ProductoCreate, db: DbSession, current_user: CurrentUser):
    service = ProductoService(db)
    return service.create(producto)

@router.get("", response_model=list[ProductoResponse])
def listar_productos(skip: int = 0, limit: int = 100, db: DbSession = None, current_user: CurrentUser = None):
    service = ProductoService(db)
    return service.get_all(skip, limit)

@router.get("/low-stock", response_model=list[ProductoResponse])
def productos_bajo_stock(threshold: int = 10, db: DbSession = None, current_user: CurrentUser = None):
    service = ProductoService(db)
    return service.get_low_stock(threshold)

@router.get("/{producto_id}", response_model=ProductoResponse)
def obtener_producto(producto_id: int, db: DbSession, current_user: CurrentUser):
    service = ProductoService(db)
    return service.get_by_id(producto_id)

@router.put("/{producto_id}", response_model=ProductoResponse)
def actualizar_producto(producto_id: int, producto: ProductoUpdate, db: DbSession, current_user: CurrentUser):
    service = ProductoService(db)
    return service.update(producto_id, producto)

@router.delete("/{producto_id}", status_code=204)
def eliminar_producto(producto_id: int, db: DbSession, current_user: CurrentUser):
    service = ProductoService(db)
    service.delete(producto_id)
    return None

# ==================== routes/usuario.py ====================
from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.usuario import UsuarioService
from services.auth import AuthService
from schemas.usuario import UsuarioCreate, UsuarioUpdate, UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/usuarios", tags=["Usuarios"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=UsuarioResponse, status_code=201)
def crear_usuario(usuario: UsuarioCreate, db: DbSession):
    """Registro público de usuario - No requiere autenticación"""
    service = UsuarioService(db)
    return service.create(usuario)

@router.get("", response_model=list[UsuarioResponse])
def listar_usuarios(skip: int = 0, limit: int = 100, db: DbSession = None, current_user: CurrentUser = None):
    service = UsuarioService(db)
    return service.get_all(skip, limit)

@router.get("/me", response_model=UsuarioResponse)
def obtener_perfil(current_user: CurrentUser):
    """Obtener información del usuario autenticado"""
    return current_user

@router.get("/{usuario_id}", response_model=UsuarioResponse)
def obtener_usuario(usuario_id: int, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    return service.get_by_id(usuario_id)

@router.put("/{usuario_id}", response_model=UsuarioResponse)
def actualizar_usuario(usuario_id: int, usuario: UsuarioUpdate, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    return service.update(usuario_id, usuario)

@router.delete("/{usuario_id}", status_code=204)
def eliminar_usuario(usuario_id: int, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    service.delete(usuario_id)
    return None

# ==================== routes/auth.py ====================
from typing import Annotated
from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from config.database import get_db
from services.auth import AuthService
from schemas.auth import Token, LoginRequest

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/auth", tags=["Autenticación"])

@router.post("/login", response_model=Token)
def login(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    """Login con OAuth2 - Para Swagger UI"""
    auth_service = AuthService(db)
    return auth_service.login(form_data.username, form_data.password)

@router.post("/login-json", response_model=Token)
def login_json(login_data: LoginRequest, db: DbSession):
    """Login con JSON - Para clientes externos"""
    auth_service = AuthService(db)
    return auth_service.login(login_data.email, login_data.password)

# ==================== main.py ====================
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config.database import Base, engine
from routes import producto, usuario, auth

# Crear tablas
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="API CRUD Multi-Entidad con JWT",
    description="API con arquitectura por capas y autenticación JWT - Python 3.14",
    version="2.0.0"
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción especificar dominios exactos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar routers
app.include_router(auth.router)
app.include_router(usuario.router)
app.include_router(producto.router)

@app.get("/")
def root():
    return {
        "mensaje": "API CRUD con arquitectura por capas y JWT",
        "version": "2.0.0",
        "python": "3.14",
        "arquitectura": "Clean Architecture (Capas)",
        "seguridad": "JWT Bearer Token",
        "entidades": ["Productos", "Usuarios"],
        "autenticacion": {
            "registro": "POST /usuarios",
            "login": "POST /auth/login",
            "perfil": "GET /usuarios/me"
        },
        "docs": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)