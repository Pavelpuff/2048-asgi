from django.db import models
from django.contrib.auth.models import User

class Level(models.Model):
    name = models.CharField(max_length=50)
    grid_size = models.IntegerField(default=4)
    target_score = models.IntegerField(default=2048)

    def __str__(self):
        return f"{self.name} ({self.grid_size}x{self.grid_size})"

class Score(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scores')
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name='scores')
    points = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Index for fast Top-5 retrieval
        indexes = [
            models.Index(fields=['level', '-points']),
        ]
        ordering = ['-points']

    def __str__(self):
        return f"{self.user.username} - {self.points} pts"