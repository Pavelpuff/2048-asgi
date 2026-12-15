from django.contrib import admin
from .models import Level, Score

@admin.register(Level)
class LevelAdmin(admin.ModelAdmin):
    list_display = ('name', 'grid_size', 'target_score')

@admin.register(Score)
class ScoreAdmin(admin.ModelAdmin):
    list_display = ('user', 'level', 'points', 'created_at')
    list_filter = ('level',)
