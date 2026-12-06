"""Autenticação JWT compartilhada entre os módulos.

Dois papéis:
- admin: usuário do Django (is_staff) — acesso total
- funcionario: registro em funcionarios.Funcionario — acesso ao terminal
"""
from ninja.security import HttpBearer
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from django.contrib.auth import get_user_model

from funcionarios.models import Funcionario

User = get_user_model()


class JWTAuth(HttpBearer):
    """Valida Bearer JWT e resolve o titular conforme o claim `role`.

    Retorna o objeto autenticado (User ou Funcionario) ou None.
    """

    def authenticate(self, request, token):
        try:
            access = AccessToken(token)
        except TokenError:
            return None

        role = access.get('role')

        if role == 'admin':
            user_id = access.get('user_id')
            if user_id is None:
                return None
            return User.objects.filter(pk=user_id, is_active=True, is_staff=True).first()

        if role == 'funcionario':
            func_id = access.get('func_id')
            if func_id is None:
                return None
            return Funcionario.objects.filter(pk=func_id, ativo=True).first()

        return None


class AdminAuth(JWTAuth):
    """Exige JWT de administrador (is_staff)."""

    def authenticate(self, request, token):
        obj = super().authenticate(request, token)
        if obj is not None and getattr(obj, 'is_staff', False):
            return obj
        return None


class FuncionarioAuth(JWTAuth):
    """Exige JWT de funcionário ativo."""

    def authenticate(self, request, token):
        obj = super().authenticate(request, token)
        if obj is not None and isinstance(obj, Funcionario):
            return obj
        return None


class AnyAuth(JWTAuth):
    """Aceita admin ou funcionário autenticado."""


# ---------- emissão de tokens ----------

def issue_admin_tokens(user):
    refresh = RefreshToken.for_user(user)
    refresh['role'] = 'admin'
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'usuario': {'id': user.id, 'nome': user.get_full_name() or user.username, 'email': user.email},
    }


def issue_funcionario_tokens(func):
    refresh = RefreshToken()
    refresh['role'] = 'funcionario'
    refresh['func_id'] = str(func.id)
    refresh['nome'] = func.nome
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'funcionario': {
            'id': func.id,
            'nome': func.nome,
            'cargo': func.cargo,
            'departamento': func.departamento,
            'cpf': func.cpf,
            'tipoAcesso': func.tipo_acesso,
        },
    }
