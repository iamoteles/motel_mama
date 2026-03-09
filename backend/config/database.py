from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
import os

DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://root:Motel2025@127.0.0.1:3307/mmama")
#DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://dondemamar:iFf94x+D#!01-29#!@69.62.66.165:3306/mmama")

engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
