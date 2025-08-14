# Real-time AI Voice Transcription MVP

A complete MVP for real-time voice-to-text transcription using **Vosk** for offline speech recognition, with AI-powered summaries and voice commands.

## 🚀 Features

- **Real-time Offline Transcription** using Vosk
- **Multi-language Support** (English, Arabic, French)
- **AI-powered Summaries** generated every 30 seconds
- **Voice Commands** ("Next bullet", "Highlight", "Summarize")
- **Export Options** (TXT, Markdown, Notion format)
- **Local Storage** for session persistence
- **Mobile-responsive** design

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **Python** (v3.8 or higher)
- **pip** (Python package manager)

## 🛠️ Setup Instructions

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Download Vosk Model

Run the model downloader script:

```bash
python download_vosk_model.py
```

This will download the small English model (~40MB). For better accuracy, you can manually download larger models from [Vosk Models](https://alphacephei.com/vosk/models/).

### 3. Install Node.js Dependencies

```bash
npm install
```

### 4. Start the Application

```bash
npm run dev
```

This will start both the Vosk Python server and the React frontend.

## 🎯 How It Works

### Backend (Vosk Server)
- **Real-time Audio Processing**: Receives audio streams via WebSocket
- **Offline Speech Recognition**: Uses Vosk models for transcription
- **Voice Command Detection**: Identifies commands like "highlight", "summarize"
- **AI Summarization**: Generates summaries every 30 seconds
- **Multi-language Support**: Switch between English, Arabic, French

### Frontend (React App)
- **Audio Capture**: Web Audio API for microphone access
- **Real-time Display**: Live transcription and partial results
- **Voice Commands**: Manual buttons + voice activation
- **Export Functionality**: Multiple format support
- **Session Management**: Local storage for persistence

## 🎤 Voice Commands

- **"Next bullet"** - Format as bullet point
- **"Highlight"** - Highlight last transcription
- **"Summarize"** - Generate immediate summary
- **"New paragraph"** - Start new section
- **"Action item"** - Mark as action item

## 📁 Project Structure

```
├── vosk_server.py          # Python Vosk transcription server
├── download_vosk_model.py  # Model downloader script
├── requirements.txt        # Python dependencies
├── src/
│   ├── components/         # React components
│   ├── hooks/             # Custom React hooks
│   └── App.tsx            # Main application
└── README.md              # This file
```

## 🔧 Configuration

### Language Models

To add more languages, download additional Vosk models:

```bash
# Arabic model
wget https://alphacephei.com/vosk/models/vosk-model-ar-mgb2-0.4.zip

# French model  
wget https://alphacephei.com/vosk/models/vosk-model-fr-0.22-lgraph.zip
```

Extract them and update the model paths in `vosk_server.py`.

### Audio Settings

Adjust audio processing in `AudioProcessor.tsx`:
- **Sample Rate**: 16000 Hz (required by Vosk)
- **Buffer Size**: 1024 samples (for low latency)
- **Channels**: 1 (mono)

## 🚀 Production Deployment

### For Production Use:

1. **Replace Mock AI**: Integrate real AI models for summarization
2. **Add Authentication**: Implement user accounts and sessions
3. **Database Storage**: Replace local storage with proper database
4. **Model Optimization**: Use larger, more accurate Vosk models
5. **Error Handling**: Add comprehensive error handling and logging

### Recommended Production Stack:
- **Backend**: FastAPI + Vosk + PostgreSQL
- **Frontend**: React + TypeScript + Tailwind CSS
- **AI Models**: Vosk + GPT4All/LLaMA2 for summarization
- **Deployment**: Docker + nginx + SSL

## 🐛 Troubleshooting

### Common Issues:

1. **"No Vosk model found"**
   - Run `python download_vosk_model.py`
   - Or manually download and extract a model

2. **Audio not working**
   - Check microphone permissions in browser
   - Ensure HTTPS for production (required for microphone access)

3. **WebSocket connection fails**
   - Check if Python server is running on port 3001
   - Verify firewall settings

4. **Poor transcription quality**
   - Download a larger, more accurate model
   - Ensure good microphone quality and quiet environment

## 📝 License

MIT License - feel free to use for personal and commercial projects.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review Vosk documentation: https://alphacephei.com/vosk/
- Open an issue on GitHub