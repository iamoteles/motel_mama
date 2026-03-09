from pydantic import BaseModel, Field

class ArqueoUpdate(BaseModel):
    numero: int = Field(..., description="Número de arqueo a establecer")

class ArqueoResponse(BaseModel):
    numero: int
    
    class Config:
        from_attributes = True