/* ============================================
   CareSetu — AI Chatbot Page (MAJOR MODULE)
   ============================================ */

const ChatbotPage = {
  sessionId: null,
  initialized: false,

  init() {
    if (!this.sessionId) this.sessionId = 'chat-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    const container = document.getElementById('page-chatbot');

    if (!this.initialized) {
      container.innerHTML = `
        <div class="chat-container">
          <div class="chat-header" style="padding:16px; border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between;">
            <div class="flex items-center gap-md">
              <span style="font-size:28px">🤖</span>
              <div>
                <h2 style="font-family:var(--font-display); font-size:18px; font-weight:700;">AI Health Guide</h2>
                <p class="text-muted" style="font-size:12px;">Describe symptoms · Get specialist recommendations</p>
              </div>
            </div>
            <button class="btn btn-sm btn-secondary" onclick="ChatbotPage.resetChat()">🔄 New Chat</button>
          </div>

          <div class="chat-messages" id="chat-messages"></div>

          <div class="chat-input-area">
            <input type="text" class="chat-input" id="chat-input" placeholder="Describe your symptoms..." maxlength="500"
              onkeydown="if(event.key==='Enter')ChatbotPage.sendMessage()">
            <button class="chat-send-btn" onclick="ChatbotPage.sendMessage()" id="chat-send-btn">➤</button>
          </div>
        </div>
      `;
      this.initialized = true;
      // Send initial greeting
      this.sendToBot('hello');
    }
  },

  async sendMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';

    // Show user message
    this.addBubble(msg, 'user');

    // Show typing indicator
    this.showTyping();

    // Send to backend
    await this.sendToBot(msg);
  },

  async sendToBot(message) {
    const data = await App.api('/chatbot/message', {
      method: 'POST',
      body: JSON.stringify({ sessionId: this.sessionId, message })
    });

    this.hideTyping();

    if (!data) {
      this.addBubble("I'm having trouble connecting. Please try again.", 'bot');
      return;
    }

    if (data.type === 'emergency') {
      this.handleEmergency(data);
    } else {
      this.addBotMessage(data);
    }
  },

  addBubble(text, type) {
    const container = document.getElementById('chat-messages');
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble chat-bubble-${type}`;
    bubble.textContent = text;
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  },

  addBotMessage(data) {
    const container = document.getElementById('chat-messages');
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble chat-bubble-bot';

    let html = '';

    // Main message (render bold text)
    if (data.message) {
      html += `<p style="margin-bottom:6px;">${this.renderMarkdown(data.message)}</p>`;
    }
    if (data.subMessage) {
      html += `<p style="font-size:13px; color:var(--text-secondary);">${this.renderMarkdown(data.subMessage)}</p>`;
    }

    // Specialization suggestion
    if (data.type === 'suggestion' && data.specialization) {
      html += `
        <div style="margin-top:12px; padding:12px; background:rgba(37,99,235,0.05); border-radius:8px; border:1px solid var(--border-accent);">
          <div style="font-size:14px; font-weight:600; margin-bottom:8px;">🎯 Recommended: ${data.specialization}</div>
          <button class="btn btn-primary btn-sm" onclick="ChatbotPage.findDoctors('${data.specialization}')">Show Nearby Doctors →</button>
        </div>
      `;
    }

    // Action buttons
    if (data.actions) {
      html += '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;">';
      data.actions.forEach(a => {
        html += `<button class="btn btn-sm btn-outline" onclick="ChatbotPage.handleAction('${a.action}')">${a.label}</button>`;
      });
      html += '</div>';
    }

    // Suggestion chips
    if (data.suggestions) {
      html += '<div class="chat-suggestions">';
      data.suggestions.forEach(s => {
        html += `<button class="chat-suggestion-chip" onclick="ChatbotPage.quickReply('${s.replace(/'/g, "\\'")}')">${s}</button>`;
      });
      html += '</div>';
    }

    bubble.innerHTML = html;
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  },

  handleEmergency(data) {
    const container = document.getElementById('chat-messages');
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble chat-bubble-emergency';
    bubble.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:48px; margin-bottom:8px;">🚨</div>
        <h3 style="color:var(--sos); font-family:var(--font-display); font-size:18px;">EMERGENCY DETECTED</h3>
        <p style="color:var(--text-secondary); font-size:14px; margin:8px 0;">${data.message}</p>
        <p style="font-size:13px; color:var(--text-muted);">${data.subMessage}</p>
        <button class="btn btn-danger mt-md" onclick="ChatbotPage.goToAmbulance()" style="width:100%;">
          🚑 Book Ambulance NOW
        </button>
        <button class="btn btn-secondary btn-sm mt-md" onclick="window.open('tel:108')" style="width:100%;">
          📞 Call 108 (Emergency Helpline)
        </button>
      </div>
    `;
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  },

  showTyping() {
    const container = document.getElementById('chat-messages');
    const typing = document.createElement('div');
    typing.className = 'typing-indicator';
    typing.id = 'typing-indicator';
    typing.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    container.appendChild(typing);
    container.scrollTop = container.scrollHeight;
  },

  hideTyping() {
    const el = document.getElementById('typing-indicator');
    if (el) el.remove();
  },

  quickReply(text) {
    document.getElementById('chat-input').value = text;
    this.sendMessage();
  },

  renderMarkdown(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  },

  findDoctors(specialization) {
    App.navigateTo('hospitals');
    setTimeout(() => {
      const searchInput = document.getElementById('hospital-search');
      if (searchInput) {
        searchInput.value = specialization;
        HospitalsPage.search(specialization);
      }
    }, 500);
  },

  handleAction(action) {
    switch(action) {
      case 'hospitals': App.navigateTo('hospitals'); break;
      case 'medicine': App.navigateTo('medicine'); break;
      case 'ambulance': this.goToAmbulance(); break;
      case 'restart': this.resetChat(); break;
    }
  },

  goToAmbulance() {
    App.navigateTo('ambulance');
    setTimeout(() => {
      if (typeof AmbulancePage !== 'undefined') AmbulancePage.triggerSOS();
    }, 300);
  },

  async resetChat() {
    await App.api('/chatbot/reset', {
      method: 'POST',
      body: JSON.stringify({ sessionId: this.sessionId })
    });
    this.sessionId = 'chat-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    this.initialized = false;
    this.init();
    App.toast('Chat reset', 'info');
  }
};
