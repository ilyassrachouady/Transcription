// Define types that are available in AudioWorklet scope
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
  process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>
  ): boolean;
}

declare const currentTime: number;
declare const sampleRate: number;
declare function registerProcessor(
  name: string,
  processorCtor: new () => AudioWorkletProcessor
): void;

class AudioRecorderWorklet extends AudioWorkletProcessor {
  process(
    inputs: Float32Array[][],
    _outputs: Float32Array[][],
    _parameters: Record<string, Float32Array>
  ): boolean {
    // Get the first channel of the first input
    const input = inputs[0]?.[0];
    
    if (input && input.length > 0) {
      // Post the audio data to the main thread
      this.port.postMessage({
        audioData: input.buffer,
        timestamp: currentTime * 1000,
        sampleRate
      });
    }
    
    return true; // Keep the processor running
  }
}

registerProcessor('audio-recorder-processor', AudioRecorderWorklet);
