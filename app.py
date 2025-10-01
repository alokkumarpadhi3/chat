from flask import Flask, render_template, request, send_from_directory
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import time
import secrets
from dotenv import load_dotenv
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-fallback-secret-key')
CORS(app)
socketio = SocketIO(app)


users = {}
typing_users = set()
message_statuses = {}

@app.route('/')
def home():
    return render_template('index.html')

@socketio.on('connect')
def handle_connect():
    print('Client connected')

@app.route('/manifest.json')
def manifest():
    return send_from_directory('static', 'manifest.json')

@app.route('/service-worker.js')
def service_worker():
    response = send_from_directory('static', 'service-worker.js')
    response.headers['Content-Type'] = 'application/javascript'
    return response

@socketio.on('join')
def handle_join(data):
    users[request.sid] = {
        'username': data['username'],
    }
    emit('user_joined', {'username': data['username']}, broadcast=True)

@socketio.on('message')
def handle_message(data):
    if request.sid in users:
        message_data = {
            'username': users[request.sid]['username'],
            'message': data['message'],
            'messageId': data['messageId'],
            'timestamp': time.time()
        }
        message_statuses[data['messageId']] = {
            'delivered': [],
            'read': []
        }
        emit('new_message', message_data, broadcast=True)

@socketio.on('message_delivered')
def handle_message_delivered(data):
    if data['messageId'] in message_statuses:
        message_statuses[data['messageId']]['delivered'].append(users[request.sid]['username'])
        emit('message_delivered', {
            'messageId': data['messageId'],
            'to': data['to']
        }, room=next(sid for sid, user in users.items() if user['username'] == data['to']))

@socketio.on('message_read')
def handle_message_read(data):
    if data['messageId'] in message_statuses:
        message_statuses[data['messageId']]['read'].append(users[request.sid]['username'])
        emit('message_read', {
            'messageId': data['messageId'],
            'by': users[request.sid]['username']
        }, broadcast=True)

@socketio.on('typing')
def handle_typing(data):
    if request.sid in users:
        username = users[request.sid]['username']
        if data['typing']:
            typing_users.add(username)
        else:
            typing_users.discard(username)
        emit('typing_status', {'users': list(typing_users)}, broadcast=True)

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in users:
        username = users[request.sid]['username']
        del users[request.sid]
        typing_users.discard(username)
        emit('user_left', {'username': username}, broadcast=True)

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    socketio.run(app, 
                 host='0.0.0.0',
                 port=port,
                 debug=False)  # Set debug to False in production
