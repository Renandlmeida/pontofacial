import uuid
from datetime import datetime
from typing import Optional

from pydantic import ConfigDict

import numpy as np
from ninja import Router, Schema
from ninja.errors import HttpError

from common.auth import AdminAuth, AnyAuth
from .models import Employee, Punch

router = Router(tags=['ponto'])

LIMIAR_FACIAL = 0.6


# ---------- schemas ----------

class EmployeeIn(Schema):
    nome: str
    cargo: str = ''
    codigo: str = ''
    faceDescriptor: Optional[list] = None


class EmployeeOut(Schema):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    nome: str
    cargo: str
    codigo: str


class PunchIn(Schema):
    tipo: str
    codigo: Optional[str] = None
    faceDescriptor: Optional[list] = None
    liveness: Optional[bool] = None


class PunchOut(Schema):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    funcionarioId: Optional[uuid.UUID]
    nome: str
    tipo: str
    metodo: str
    criadoEm: datetime


# ---------- employees ----------

@router.get('/employees', response=list[EmployeeOut], auth=AdminAuth())
def list_employees(request):
    return Employee.objects.all()


@router.post('/employees', response=EmployeeOut, auth=AdminAuth())
def create_employee(request, payload: EmployeeIn):
    emp = Employee(
        nome=payload.nome.strip(),
        cargo=payload.cargo.strip(),
        codigo=payload.codigo.strip(),
        face_descriptor=payload.faceDescriptor,
    )
    try:
        emp.save()
    except Exception:
        raise HttpError(409, 'Código funcional já cadastrado.')
    return emp


@router.delete('/employees/{emp_id}', response=dict, auth=AdminAuth())
def delete_employee(request, emp_id):
    try:
        Employee.objects.get(pk=emp_id).delete()
    except Employee.DoesNotExist:
        raise HttpError(404, 'Profissional não encontrado.')
    return {}


# ---------- punches ----------

def distancia_facial(a, b):
    if not isinstance(a, list) or not isinstance(b, list) or len(a) != len(b):
        return float('inf')
    return float(np.linalg.norm(np.asarray(a, dtype=float) - np.asarray(b, dtype=float)))


def match_face(descriptor):
    best, best_dist = None, float('inf')
    for emp in Employee.objects.exclude(face_descriptor__isnull=True):
        d = distancia_facial(descriptor, emp.face_descriptor)
        if d < best_dist:
            best, best_dist = emp, d
    return best if best_dist < LIMIAR_FACIAL else None


@router.post('/punches', response=PunchOut, auth=AnyAuth())
def create_punch(request, payload: PunchIn):
    if payload.tipo not in ('entrada', 'saida'):
        raise HttpError(422, 'Tipo deve ser "entrada" ou "saida".')

    emp = None
    metodo = ''
    if payload.faceDescriptor:
        emp = match_face(payload.faceDescriptor)
        if emp:
            metodo = 'facial+liveness' if payload.liveness else 'facial'
    if not emp and payload.codigo:
        emp = Employee.objects.filter(codigo=payload.codigo.strip()).first()
        if emp:
            metodo = 'codigo'
    if not emp:
        raise HttpError(404, 'Profissional não identificado')

    punch = Punch.objects.create(
        employee=emp,
        nome=emp.nome,
        tipo=payload.tipo,
        metodo=metodo,
    )
    return punch


@router.get('/punches', response=list[PunchOut], auth=AnyAuth())
def list_punches(request, data: Optional[str] = None, de: Optional[str] = None, ate: Optional[str] = None):
    qs = Punch.objects.select_related('employee')
    if data:
        qs = qs.filter(criado_em__date=data)
    if de:
        qs = qs.filter(criado_em__date__gte=de)
    if ate:
        qs = qs.filter(criado_em__date__lte=ate)
    return qs
