const socket = io();
let username = '';
let typingTimeout;
let onlineUsers = new Set();
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 3;

function initializeChat() {
    username = prompt('Enter your username:');
    if (username) {
        socket.emit('join', { username: username });
    } else {
        setTimeout(initializeChat, 100);
    }
}

socket.on('connect', () => {
    console.log('Connected to server');
    if (username) {
        socket.emit('join', { username: username });
    } else {
        initializeChat();
    }
});

socket.on('disconnect', () => {
    console.log('Disconnected from server');
    handleDisconnect();
});

socket.on('reconnect_required', () => {
    handleDisconnect();
});

function handleDisconnect() {
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        console.log(`Attempting to reconnect... (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
        setTimeout(() => {
            socket.emit('join', { username: username });
        }, 1000 * reconnectAttempts);
    } else {
        alert('Connection lost. Please refresh the page.');
    }
}

setInterval(() => {
    if (socket.connected) {
        socket.emit('check_connection');
    }
}, 30000);

socket.on('user_joined', (data) => {
    onlineUsers.add(data.username);
    updateOnlineStatus();
    a  appendMessage(`${data.username} joined the chat`, 'system');
});

socket.on('user_left', (data) => {
    onlineUsers.delete(data.username);
    updateOnlineStatus();
    appendMessage(`${data.username} left the chat`, 'system');
});

socket.on('new_message', (data) => {
    const messageType = data.username === username ? 'sent' : 'received';
    appendMessage(data.message, messageType, data.username, data.messageId);
    if (messageType === 'received') {
        socket.emit('read_receipt', {
            messageId: data.messageId,
            reader: username
        });
    }
});

socket.on('typing_status', (data) => {
    const typ

ingIndicator = document.getElementById('typing-indicator');
    const typingUsers = data.users.filter(user => user !== username);
    if (typingUsers.length > 0) {
        typingIndicator.textContent = `${typingUsers.join(', ')} ${typingUsers.length === 1 ? 'is' : 'are'} typing...`;
    } else {
        typingIndicator.textContent = '';
    }
});

socket.on('message_delivered', (data) => {
    updateMessageStatus(data.messageId, 'delivered');
});

socket.on('message_read', (data) => {
    updateMessageStatus(data.messageId, 'read');
});

function updateOnlineStatus() {
    const count = onlineUsers.size;
    document.getElementById('online-status').textContent = 
        `${count} ${count === 1 ? 'person' : 'people'} online`;
}

function handleTyping(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
        return;
    }
    
    clearTimeout(typingTimeout);
    socket.emit('typing', { typing: true });
    
    typingTimeout = setTimeout(() => {
        socket.emit('typing', { typing: false });
    }, 1000);
}

function sendMessage() {
    const input = document.getElementById('message-input');
    const message = input.value.trim();
    
    if (message && socket.connected) {
        const messageId = Date.now().toString();
        socket.emit('message', {
            message: message,
            messageId: messageId
        });
        input.value = '';
        input.focus();
    }
}

function appendMessage(text, type, sender = null, messageId = null) {
    const messages = document.getElementById('messages');
    const messageContainer = document.createElement('div');
    messageContainer.className = 'message-container';
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    if (messageId) {
        messageDiv.setAttribute('data-message-id', messageId);
    }
    
    if (type !== 'system') {
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        if (sender && type === 'received') {
            const senderName = document.createElement('div');
            senderName.className = 'message-sender';
            senderName.textContent = sender;
            messageContent.appendChild(senderName);
        }
        
        const messageText = document.createElement('div');
        messageText.className = 'message-text';
        messageText.textContent = text;
        messageContent.appendChild(messageText);
        
        const messageFooter = document.createElement('div');
        messageFooter.className = 'message-footer';
        
        const messageTime = document.createElement('span');
        messageTime.className = 'message-time';
        messageTime.textContent = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });
        messageFooter.appendChild(messageTime);
        
        if (type === 'sent') {
            const messageStatus = document.createElement('span');
            messageStatus.className = 'message-status';
            messageStatus.innerHTML = `<span class="tick"><i class="fas fa-check"></i></span>`;
            messageFooter.appendChild(messageStatus);
        }
        
        messageContent.appendChild(messageFooter);
        messageDiv.appendChild(messageContent);
    } else {
        messageDiv.textContent = text;
    }
    
    messageContainer.appendChild(messageDiv);
    messages.appendChild(messageContainer);
    messages.scrollTop = messages.scrollHeight;
}

function updateMessageStatus(messageId, status) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (messageElement) {
        const statusElement = messageElement.querySelector('.message-status');
        if (statusElement) {
            if (status === 'delivered') {
                statusElement.innerHTML = `<span class="tick delivered"><i class="fas fa-check-double"></i></span>`;
            } else if (status === 'read') {
                statusElement.innerHTML = `<span class="tick read"><i class="fas fa-check-double"></i></span>`;
            }
        }
    }
}

// Initialize emoji button
document.getElementById('emoji-button').addEventListener('click', function() {
    const input = document.getElementById('message-input');
    input.value += '😊';
    input.focus();
});

// Focus input on load
window.onload = function() {
    document.getElementById('message-input').focus();
};
