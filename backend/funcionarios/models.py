import uuid

from django.contrib.auth.hashers import check_password, make_password
from django.db import models
from django.utils import timezone


class Funcionario(models.Model):
    TIPOS_ACESSO = [
        ('facial', 'Biometria facial'),
        ('codigo', 'Código funcional'),
        ('ambos', 'Facial + Código'),
    ]
    JORNADAS = [
        ('clt_44', 'CLT — 44h semanais'),
        ('meio_periodo', 'Meio período — 20h/semana'),
        ('escala_12x36', 'Escala 12x36'),
        ('pj', 'PJ / Contrato'),
        ('estagio', 'Estágio'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField('Nome completo', max_length=200)
    cpf = models.CharField('CPF', max_length=11, unique=True)  # somente dígitos
    email = models.EmailField('E-mail', blank=True)
    telefone = models.CharField('Telefone', max_length=20, blank=True)
    cargo = models.CharField('Cargo', max_length=120, blank=True)
    departamento = models.CharField('Departamento', max_length=120, blank=True)
    data_admissao = models.DateField('Data de admissão', null=True, blank=True)
    jornada = models.CharField('Jornada', max_length=40, blank=True, choices=JORNADAS)
    tipo_acesso = models.CharField('Tipo de acesso', max_length=20, default='ambos', choices=TIPOS_ACESSO)
    ativo = models.BooleanField('Ativo', default=True)
    senha_hash = models.CharField('Hash da senha', max_length=128, blank=True)
    criado_em = models.DateTimeField('Criado em', default=timezone.now)

    class Meta:
        verbose_name = 'Funcionário'
        verbose_name_plural = 'Funcionários'
        ordering = ['nome']

    def __str__(self):
        return f'{self.nome} ({self.cpf})'

    def set_senha(self, senha):
        self.senha_hash = make_password(senha)

    def check_senha(self, senha):
        return bool(self.senha_hash) and check_password(senha, self.senha_hash)
