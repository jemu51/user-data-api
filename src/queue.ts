import { User } from './types';

interface QueueItem {
  id: number;
  resolve: (value: User) => void;
  reject: (reason: any) => void;
}

export class AsyncQueue {
  private queue: QueueItem[] = [];
  private processing = false;
  private readonly delay = 200; // 200ms delay for database simulation

  async add(id: number): Promise<User> {
    return new Promise((resolve, reject) => {
      this.queue.push({ id, resolve, reject });
      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      if (!item) continue;

      try {
        // Simulate database call with 200ms delay
        await this.simulateDatabaseCall(item.id);
        item.resolve({ id: item.id, name: `User ${item.id}`, email: `user${item.id}@example.com` });
      } catch (error) {
        item.reject(error);
      }
    }

    this.processing = false;
  }

  private async simulateDatabaseCall(id: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
      }, this.delay);
    });
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  isProcessing(): boolean {
    return this.processing;
  }
}
