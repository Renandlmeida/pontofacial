import uuid
from datetime import date, datetime
from typing import Optional

from ninja import Schema


class FuncionarioIn(Schema):
    nome: str
    cpf: str
    email: str = ''
    telefone: str = ''
    cargo: str = ''
    departamento: str = ''
    data_admissao: Optional[date] = None
    jornada: str = ''
    tipo_acesso: str = 'ambos'


class FuncionarioUpdate(Schema):
    nome: Optional[str] = None
    cpf: Optional[str] = None
    email: Optional[str] = None
    telefone: Optional[str] = None
    cargo: Optional[str] = None
    departamento: Optional[str] = None
    data_admissao: Optional[date] = None
    jornada: Optional[str] = None
    tipo_acesso: Optional[str] = None
    ativo: Optional[bool] = None


class FuncionarioOut(Schema):
    id: uuid.UUID
    nome: str
    cpf: str
    email: str
    telefone: str
    cargo: str
    departamento: str
    data_admissao: Optional[date]
    jornada: str
    tipo_acesso: str
    ativo: bool
    criado_em: datetime


class CredencialOut(Schema):
    cpf: str
    senha_temporaria: str


class FuncionarioCreateOut(Schema):
    funcionario: FuncionarioOut
    credencial: CredencialOut
