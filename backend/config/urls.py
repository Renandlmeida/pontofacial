from django.contrib import admin
from django.urls import path
from ninja import NinjaAPI

from common.api import router as auth_router
from funcionarios.api import router as funcionarios_router
from ponto.api import router as ponto_router

api = NinjaAPI(
    title='PontoFacial API',
    version='1.0.0',
    description='API de gestão de ponto corporativo — biometria facial, funcionários e relatórios.',
    docs_url='/docs',
    urls_namespace='api',
)

api.add_router('/auth/', auth_router)
api.add_router('/funcionarios', funcionarios_router)
api.add_router('/', ponto_router)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', api.urls),
]
