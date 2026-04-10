const symptomsDB = require('./symptoms.json');

class ChatbotEngine {
  constructor() {
    this.sessions = new Map();
  }

  getSession(sessionId) {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, {
        id: sessionId,
        messages: [],
        collectedSymptoms: [],
        suggestedSpecialization: null,
        step: 'greeting',
        context: {}
      });
    }
    return this.sessions.get(sessionId);
  }

  processMessage(sessionId, userMessage) {
    const session = this.getSession(sessionId);
    const msg = userMessage.toLowerCase().trim();

    // Store user message
    session.messages.push({ role: 'user', text: userMessage, timestamp: Date.now() });

    // 1) Emergency detection — highest priority
    const emergency = this.detectEmergency(msg);
    if (emergency) {
      const response = {
        type: 'emergency',
        message: "🚨 EMERGENCY DETECTED — This sounds like a medical emergency!",
        subMessage: "I'm directing you to emergency services immediately. Every second counts.",
        action: 'ambulance',
        detectedKeywords: emergency
      };
      session.messages.push({ role: 'bot', ...response, timestamp: Date.now() });
      return response;
    }

    // 2) Process based on conversation step
    let response;
    switch (session.step) {
      case 'greeting':
        response = this.handleGreeting(session, msg);
        break;
      case 'collecting_symptoms':
        response = this.handleSymptomCollection(session, msg);
        break;
      case 'asking_duration':
        response = this.handleDuration(session, msg);
        break;
      case 'asking_additional':
        response = this.handleAdditional(session, msg);
        break;
      case 'suggesting':
        response = this.handleSuggestion(session, msg);
        break;
      default:
        response = this.handleGreeting(session, msg);
    }

    session.messages.push({ role: 'bot', ...response, timestamp: Date.now() });
    return response;
  }

  handleGreeting(session, msg) {
    // Check if message already contains symptoms
    const detectedSymptoms = this.extractSymptoms(msg);
    if (detectedSymptoms.length > 0) {
      session.collectedSymptoms = detectedSymptoms;
      session.step = 'asking_duration';
      const primary = detectedSymptoms[0];
      const symptomData = symptomsDB.symptoms[primary];
      return {
        type: 'question',
        message: `I'm sorry to hear that. Let me help you find the right care.`,
        subMessage: symptomData?.followUp || `How long have you been experiencing ${primary}?`,
        collectedSymptoms: detectedSymptoms
      };
    }

    session.step = 'collecting_symptoms';
    return {
      type: 'greeting',
      message: "Hello! I'm your CareSetu health assistant. 👋",
      subMessage: "Please describe your symptoms and I'll help you find the right doctor. For example: 'I have a headache and fever' or 'My child has a cough'.",
      suggestions: ['I have a headache', 'Stomach pain', 'Skin rash', 'Feeling anxious', 'My child is sick']
    };
  }

  handleSymptomCollection(session, msg) {
    const detectedSymptoms = this.extractSymptoms(msg);
    if (detectedSymptoms.length === 0) {
      return {
        type: 'clarification',
        message: "I want to make sure I understand correctly.",
        subMessage: "Could you describe your symptoms in more detail? For example, are you experiencing any pain, fever, rash, or discomfort?",
        suggestions: ['Head pain', 'Fever', 'Stomach ache', 'Joint pain', 'Cough and cold', 'Skin problem']
      };
    }

    session.collectedSymptoms = [...new Set([...session.collectedSymptoms, ...detectedSymptoms])];
    session.step = 'asking_duration';
    const primary = detectedSymptoms[0];
    const symptomData = symptomsDB.symptoms[primary];

    return {
      type: 'question',
      message: `I understand. I've noted: ${session.collectedSymptoms.map(s => `**${s}**`).join(', ')}.`,
      subMessage: symptomData?.followUp || `How long have you been experiencing these symptoms?`,
      collectedSymptoms: session.collectedSymptoms
    };
  }

  handleDuration(session, msg) {
    session.context.duration = msg;
    session.step = 'asking_additional';

    const primary = session.collectedSymptoms[0];
    const symptomData = symptomsDB.symptoms[primary];
    const relatedSymptoms = symptomData?.related || [];

    if (relatedSymptoms.length > 0) {
      const unmentioned = relatedSymptoms.filter(s => !session.collectedSymptoms.includes(s));
      if (unmentioned.length > 0) {
        return {
          type: 'question',
          message: "Thank you. Just a couple more questions to help me suggest the right specialist.",
          subMessage: `Are you also experiencing any of these: ${unmentioned.slice(0, 3).join(', ')}?`,
          suggestions: [...unmentioned.slice(0, 3).map(s => `Yes, ${s}`), 'No, nothing else']
        };
      }
    }

    // Skip to suggestion if no related symptoms to ask about
    return this.generateSuggestion(session);
  }

  handleAdditional(session, msg) {
    // Check for additional symptoms in the response
    const additionalSymptoms = this.extractSymptoms(msg);
    if (additionalSymptoms.length > 0) {
      session.collectedSymptoms = [...new Set([...session.collectedSymptoms, ...additionalSymptoms])];
    }

    return this.generateSuggestion(session);
  }

  handleSuggestion(session, msg) {
    if (msg.includes('more') || msg.includes('other') || msg.includes('different')) {
      return {
        type: 'options',
        message: "Here are some additional options you might consider:",
        subMessage: "You can also search for hospitals directly or use our medicine delivery service.",
        actions: [
          { label: '🏥 Search Hospitals', action: 'hospitals' },
          { label: '💊 Order Medicine', action: 'medicine' },
          { label: '🔄 Start Over', action: 'restart' }
        ]
      };
    }

    if (msg.includes('thank') || msg.includes('bye') || msg.includes('ok')) {
      session.step = 'greeting';
      return {
        type: 'farewell',
        message: "You're welcome! Take care and get well soon. 💙",
        subMessage: "Remember, if symptoms worsen or you face an emergency, use the SOS button for immediate help.",
      };
    }

    // Default: suggest again or restart
    return this.generateSuggestion(session);
  }

  generateSuggestion(session) {
    session.step = 'suggesting';
    const specialization = this.determineSpecialization(session.collectedSymptoms);
    session.suggestedSpecialization = specialization;
    const specInfo = symptomsDB.specializations[specialization] || {};

    return {
      type: 'suggestion',
      message: `Based on your symptoms — ${session.collectedSymptoms.map(s => `**${s}**`).join(', ')} — I recommend consulting a **${specialization}** ${specInfo.icon || ''}`,
      subMessage: specInfo.description || '',
      specialization: specialization,
      action: 'find_doctors',
      collectedSymptoms: session.collectedSymptoms,
      suggestions: ['Show nearby doctors', 'Show hospitals', 'I need something else']
    };
  }

  detectEmergency(msg) {
    const detected = symptomsDB.emergencyKeywords.filter(keyword => msg.includes(keyword));
    return detected.length > 0 ? detected : null;
  }

  extractSymptoms(msg) {
    const detected = [];
    const symptomKeys = Object.keys(symptomsDB.symptoms);

    // Sort by length (longest first) to match multi-word symptoms first
    symptomKeys.sort((a, b) => b.length - a.length);

    for (const symptom of symptomKeys) {
      if (msg.includes(symptom)) {
        detected.push(symptom);
      }
    }

    // Also check for common aliases
    const aliases = {
      'head hurts': 'headache',
      'head pain': 'headache',
      'tummy ache': 'stomach pain',
      'belly pain': 'stomach pain',
      'can\'t sleep': 'anxiety',
      'feeling low': 'depression',
      'feeling sad': 'depression',
      'runny nose': 'cold',
      'sore throat': 'cold',
      'body ache': 'fever',
      'body aches': 'fever',
      'throwing up': 'vomiting',
      'loose motion': 'stomach pain',
      'loose motions': 'stomach pain',
      'sugar problem': 'diabetes',
      'high sugar': 'diabetes',
      'bp problem': 'blood pressure',
      'high bp': 'blood pressure',
      'low bp': 'blood pressure',
      'broken bone': 'fracture',
      'skin problem': 'skin rash',
      'itchy skin': 'skin rash',
      'pee problem': 'urinary problems',
      'pregnant': 'pregnancy',
      'baby sick': 'child fever',
      'child sick': 'child fever',
      'kid sick': 'child fever',
      'toothache': 'tooth pain',
      'earache': 'ear pain'
    };

    for (const [alias, symptom] of Object.entries(aliases)) {
      if (msg.includes(alias) && !detected.includes(symptom)) {
        detected.push(symptom);
      }
    }

    return [...new Set(detected)];
  }

  determineSpecialization(symptoms) {
    if (symptoms.length === 0) return 'General Physician';

    // Count specialization votes — each symptom "votes" for its specialization
    const votes = {};
    let maxSeverity = 'low';

    for (const symptom of symptoms) {
      const data = symptomsDB.symptoms[symptom];
      if (data) {
        const spec = data.specialization;
        votes[spec] = (votes[spec] || 0) + 1;
        if (data.severity === 'critical') maxSeverity = 'critical';
        else if (data.severity === 'high' && maxSeverity !== 'critical') maxSeverity = 'high';
        else if (data.severity === 'medium' && maxSeverity === 'low') maxSeverity = 'medium';
      }
    }

    // If critical emergency, always route to Emergency Medicine
    if (maxSeverity === 'critical') return 'Emergency Medicine';

    // Return the specialization with the most votes
    let topSpec = 'General Physician';
    let topVotes = 0;
    for (const [spec, count] of Object.entries(votes)) {
      if (count > topVotes) {
        topVotes = count;
        topSpec = spec;
      }
    }

    return topSpec;
  }

  clearSession(sessionId) {
    this.sessions.delete(sessionId);
  }
}

module.exports = new ChatbotEngine();
