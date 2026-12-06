import re
import uuid

from ninja import Router, Schema
from ninja.errors import HttpError
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .auth import issue_admin_tokens, issue_funcionario_tokens
from funcionarios.models import Funcionario

router = Router(tags=['auth'])
User = get_user_model()


class AdminLoginIn(Schema):
    email: str
    senha: str


class FuncionarioLoginIn(Schema):
    cpf: str
    senha: str


class AdminTokenOut(Schema):
    access: str
    refresh: str
    usuario: dict


class FuncionarioTokenOut(Schema):
    access: str
    refresh: str
    id: uuid.UUID
    nome: str
    cargo: str
    departamento: str
    cpf: str
    tipoAcesso: str


class RefreshIn(Schema):
    refresh: str


@router.post('/admin', response=AdminTokenOut)
def admin_login(request, payload: AdminLoginIn):
    user = User.objects.filter(email__iexact=payload.email.strip()).first()
    if user is None or not user.is_staff or not user.check_password(payload.senha):
        raise HttpError(401, 'E-mail ou senha inválidos.')
    return issue_admin_tokens(user)


@router.post('/funcionario', response=FuncionarioTokenOut)
def funcionario_login(request, payload: FuncionarioLoginIn):
    cpf = re.sub(r'\D', '', payload.cpf or '')
    func = Funcionario.objects.filter(cpf=cpf).first()
    if func is None:
        raise HttpError(404, 'CPF não cadastrado na plataforma. Procure o administrador.')
    if not func.ativo:
        raise HttpError(403, 'Acesso desativado. Procure o administrador.')
    if not func.check_senha(payload.senha):
        raise HttpError(401, 'Senha incorreta. Verifique e tente novamente.')

    tokens = issue_funcionario_tokens(func)
    # perfil achatado no topo + tokens, compatível com o frontend
    return {
        'access': tokens['access'],
        'refresh': tokens['refresh'],
        **tokens['funcionario'],
    }


@router.post('/refresh', response=dict)
def refresh_token(request, payload: RefreshIn):
    try:
        refresh = RefreshToken(payload.refresh)
    except TokenError:
        raise HttpError(401, 'Refresh token inválido ou expirado.')
    return {'access': str(refresh.access_token)}
