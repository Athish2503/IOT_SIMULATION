declare module 'paho-mqtt' {
  export type MessageArrivedHandler = (message: Message) => void;
  export type ConnectionLostHandler = (error: { errorMessage: string }) => void;

  export type ConnectionOptions = {
    onSuccess?: () => void;
    onFailure?: (error: { errorMessage: string }) => void;
  };

  export class Message {
    constructor(payloadString: string);
    payloadString: string;
    destinationName: string;
  }

  export class Client {
    constructor(host: string, port: number, pathOrClientId: string, clientId?: string);
    onMessageArrived: MessageArrivedHandler;
    onConnectionLost: ConnectionLostHandler;
    connect(options: ConnectionOptions): void;
    disconnect(): void;
    subscribe(topic: string): void;
    send(message: Message): void;
    isConnected(): boolean;
  }

  const Paho: {
    Client: typeof Client;
    Message: typeof Message;
  };

  export default Paho;
}
