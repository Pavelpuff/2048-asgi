import json
import asyncio
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse, StreamingHttpResponse
from django.views.decorators.http import require_POST
from asgiref.sync import sync_to_async
from .models import Score, Level

# --- AUTH & NAVIGATION ---

def register(request):
    if request.user.is_authenticated:
        return redirect('level_select')

    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            return redirect('level_select')
    else:
        form = UserCreationForm()
    return render(request, 'gameapp/register.html', {'form': form})


@login_required(login_url='login')
def level_select(request):
    levels = Level.objects.all()
    return render(request, 'gameapp/level_select.html', {'levels': levels})


@login_required(login_url='login')
def play_game(request, level_id):
    level = get_object_or_404(Level, id=level_id)
    return render(request, 'gameapp/game.html', {'level': level})


# --- API & SSE ---

@login_required
@require_POST  # Security: allow only POST requests to prevent CSRF
def save_score(request):
    try:
        data = json.loads(request.body)
        level_id = int(data.get('level_id'))
        points = int(data.get('points'))

        level = get_object_or_404(Level, id=level_id)
        Score.objects.create(user=request.user, level=level, points=points)
        return JsonResponse({'status': 'success'})
    except (ValueError, TypeError, json.JSONDecodeError):
        return JsonResponse({'error': 'Invalid data'}, status=400)


@sync_to_async
def get_top_5_scores(level_id):
    scores = Score.objects.filter(level_id=level_id).select_related('user').order_by('-points')[:5]
    return [{"user": s.user.username, "points": s.points} for s in scores]


async def sse_leaderboard(request, level_id):
    async def event_stream():
        last_scores = None
        while True:
            current_scores = await get_top_5_scores(level_id)

            if current_scores != last_scores:
                last_scores = current_scores
                yield f"data: {json.dumps(current_scores)}\n\n"
            else:
                yield ": keepalive\n\n"

            await asyncio.sleep(1.5)

    response = StreamingHttpResponse(event_stream(), content_type='text/event-stream')
    response['Cache-Control'] = 'no-cache'
    response['X-Accel-Buffering'] = 'no'
    return response