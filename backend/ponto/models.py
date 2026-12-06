import uuid

from django.db import models
from django.utils import timezone


class Employee(models.Model):
    """Profissional apto a bater ponto (matrícula/biometria do terminal)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField('Nome', max_length=200)
    cargo = models.CharField('Cargo', max_length=120, blank=True)
    codigo = models.CharField('Código funcional', max_length=30, unique=True, blank=True)
    face_descriptor = models.JSONField('Descritor facial', null=True, blank=True)
    criado_em = models.DateTimeField('Criado em', default=timezone.now)

    class Meta:
        verbose_name = 'Profissional (ponto)'
        verbose_name_plural = 'Profissionais (ponto)'
        ordering = ['nome']

    def __str__(self):
        return self.nome


class Punch(models.Model):
    """Registro de batida de ponto."""

    TIPOS = [('entrada', 'Entrada'), ('saida', 'Saída')]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(
        Employee, null=True, blank=True, on_delete=models.SET_NULL, related_name='punches'
    )
    nome = models.CharField('Nome', max_length=200)
    tipo = models.CharField('Tipo', max_length=10, choices=TIPOS)
    metodo = models.CharField('Método', max_length=30, blank=True)
    criado_em = models.DateTimeField('Criado em', default=timezone.now)

    class Meta:
        verbose_name = 'Batida de ponto'
        verbose_name_plural = 'Batidas de ponto'
        ordering = ['-criado_em']

    def __str__(self):
        return f'{self.nome} — {self.tipo} — {self.criado_em:%d/%m/%Y %H:%M}'

    # aliases no formato esperado pelo frontend
    @property
    def funcionarioId(self):
        return self.employee_id

    @property
    def criadoEm(self):
        return self.criado_em
