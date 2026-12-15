from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    # Authentication
    path('login/', auth_views.LoginView.as_view(template_name='gameapp/login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='login'), name='logout'),
    path('register/', views.register, name='register'),

    # Game Application
    path('', views.level_select, name='level_select'),
    path('play/<int:level_id>/', views.play_game, name='play_game'),

    # API endpoints
    path('api/scores/save/', views.save_score, name='save_score'),
    path('api/leaderboard/<int:level_id>/', views.sse_leaderboard, name='sse_leaderboard'),
]