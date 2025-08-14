import React, { forwardRef, useImperativeHandle, useRef, useCallback } from 'react';

interface AudioProcessorProps {
  onAudioData: (audioData: ArrayBuffer) => void;
  isRecording: boolean;
}

interface AudioProcessorRef {
  startRecording: () => Promise<void>;
  stopRecording: () => void;
}

const AudioProcessor = forwardRef<AudioProcessorRef, AudioProcessorProps>(
  ({ onAudioData, isRecording }, ref) => {
    const audioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const workletNodeRef = useRef<AudioWorkletNode | null>(null);
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const startRecording = useCallback(async () => {
      try {
        // Request microphone access with specific constraints
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        });

        streamRef.current = stream;

        // Create audio context with correct sample rate
        audioContextRef.current = new AudioContext({
          sampleRate: 16000,
          latencyHint: 'interactive'
        });

        // Load and initialize the audio worklet
        try {
          const workletUrl = new URL('../worklets/audio-processor.worklet.ts', import.meta.url);
          await audioContextRef.current.audioWorklet.addModule(workletUrl);
        } catch (error) {
          console.error('Failed to load audio worklet:', error);
          throw new Error('Failed to initialize audio processing. Please refresh the page.');
        }

        // Create audio source
        sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);

        // Create and configure the worklet node
        workletNodeRef.current = new AudioWorkletNode(audioContextRef.current, 'audio-recorder-processor', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
          processorOptions: {
            sampleRate: 16000
          }
        });

        // Handle audio data from the worklet
        workletNodeRef.current.port.onmessage = (event) => {
          if (isRecording && event.data.audioData) {
            onAudioData(event.data.audioData);
          }
        };

        // Connect the nodes
        sourceRef.current.connect(workletNodeRef.current);
        workletNodeRef.current.connect(audioContextRef.current.destination);

        console.log('🎤 Recording started - Vosk processing enabled (using AudioWorklet)');
      } catch (error) {
        console.error('Error starting recording:', error);
        throw error;
      }
    }, [isRecording, onAudioData]);

    const stopRecording = useCallback(() => {
      try {
        // Disconnect and clean up audio nodes
        if (workletNodeRef.current) {
          workletNodeRef.current.port.onmessage = null;
          workletNodeRef.current.disconnect();
          workletNodeRef.current = null;
        }

        if (sourceRef.current) {
          sourceRef.current.disconnect();
          sourceRef.current = null;
        }

        // Stop all tracks in the stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }

        // Close audio context
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }

        console.log('🛑 Recording stopped');
      } catch (error) {
        console.error('Error stopping recording:', error);
      }
    }, []);

    useImperativeHandle(ref, () => ({
      startRecording,
      stopRecording
    }));

    return null; // This component doesn't render anything
  }
);

AudioProcessor.displayName = 'AudioProcessor';

export default AudioProcessor;