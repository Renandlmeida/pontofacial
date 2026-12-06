import re
import secrets

from ninja import Router, Schema
from ninja.errors import HttpError
from django.db import IntegrityError
from django.db.models import Q

from common.auth import AdminAuth
from .models import Funcionario
from .schemas import (
    FuncionarioIn,
    FuncionarioUpdate,
    FuncionarioOut,
    FuncionarioCreateOut,
    CredencialOut,
)

router = Router(tags=['funcionarios'], auth=AdminAuth())

SENHA_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'  # sem caracteres ambíguos


def apenas_digitos(valor):
    return re.sub(r'\D', '', str(valor or ''))


def gerar_senha(tamanho=8):
    return ''.join(secrets.choice(SENHA_CHARS) for _ in range(tamanho))


def get_funcionario(func_id):
    try:
        return Funcionario.objects.get(pk=func_id)
    except Funcionario.DoesNotExist:
        raise HttpError(404, 'Funcionário não encontrado.')


def validar_cpf(cpf):
    digitos = apenas_digitos(cpf)
    if len(digitos) != 11:
        raise HttpError(422, 'CPF inválido: deve conter 11 dígitos.')
    return digitos


@router.get('', response=list[FuncionarioOut])
def list_funcionarios(request, busca: str = '', departamento: str = '', status: str = ''):
    qs = Funcionario.objects.all()
    if departamento:
        qs = qs.filter(departamento__iexact=departamento)
    if status == 'ativo':
        qs = qs.filter(ativo=True)
    elif status == 'inativo':
        qs = qs.filter(ativo=False)
    if busca:
        termo = busca.strip()
        q = (
            Q(nome__icontains=termo)
            | Q(email__icontains=termo)
            | Q(telefone__icontains=termo)
            | Q(cargo__icontains=termo)
        )
        digits = apenas_digitos(termo)
        if digits:
            q |= Q(cpf__icontains=digits)
        qs = qs.filter(q)
    return qs.order_by('nome')


@router.post('', response=FuncionarioCreateOut)
def create_funcionario(request, payload: FuncionarioIn):
    cpf = validar_cpf(payload.cpf)
    if Funcionario.objects.filter(cpf=cpf).exists():
        raise HttpError(409, 'Já existe um funcionário cadastrado com este CPF.')

    senha_temporaria = gerar_senha()
    func = Funcionario(
        nome=payload.nome.strip(),
        cpf=cpf,
        email=payload.email.strip(),
        telefone=payload.telefone.strip(),
        cargo=payload.cargo.strip(),
        departamento=payload.departamento.strip(),
        data_admissao=payload.data_admissao,
        jornada=payload.jornada,
        tipo_acesso=payload.tipo_acesso,
    )
    func.set_senha(senha_temporaria)
    try:
        func.save()
    except IntegrityError:
        raise HttpError(409, 'Já existe um funcionário cadastrado com este CPF.')

    return {
        'funcionario': func,
        'credencial': {'cpf': func.cpf, 'senha_temporaria': senha_temporaria},
    }


@router.get('/{func_id}', response=FuncionarioOut)
def get_funcionario_detail(request, func_id):
    return get_funcionario(func_id)


@router.patch('/{func_id}', response=FuncionarioOut)
def update_funcionario(request, func_id, payload: FuncionarioUpdate):
    func = get_funcionario(func_id)
    data = payload.dict(exclude_unset=True)

    if 'cpf' in data and data['cpf'] is not None:
        novo_cpf = validar_cpf(data['cpf'])
        if Funcionario.objects.filter(cpf=novo_cpf).exclude(pk=func.pk).exists():
            raise HttpError(409, 'Já existe um funcionário cadastrado com este CPF.')
        func.cpf = novo_cpf

    for campo in ('nome', 'email', 'telefone', 'cargo', 'departamento', 'jornada', 'tipo_acesso'):
        if campo in data and data[campo] is not None:
            setattr(func, campo, str(data[campo]).strip())
    if 'data_admissao' in data:
        func.data_admissao = data['data_admissao']
    if 'ativo' in data and data['ativo'] is not None:
        func.ativo = data['ativo']

    try:
        func.save()
    except IntegrityError:
        raise HttpError(409, 'Já existe um funcionário cadastrado com este CPF.')
    return func


@router.delete('/{func_id}', response=dict)
def delete_funcionario(request, func_id):
    get_funcionario(func_id).delete()
    return {}


@router.post('/{func_id}/redefinir-senha', response=CredencialOut)
def redefinir_senha(request, func_id):
    func = get_funcionario(func_id)
    senha_temporaria = gerar_senha()
    func.set_senha(senha_temporaria)
    func.save(update_fields=['senha_hash'])
    return {'cpf': func.cpf, 'senha_temporaria': senha_temporaria}
