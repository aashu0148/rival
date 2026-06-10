import { EventEmitter } from "node:events";
import type { TaskStreamEvent } from "../../contract/index.js";
import { logger } from "../../infra/logger.js";

const MAX_LISTENERS = 1000;

interface UserScopedEvent {
  ownerId: string;
  event: TaskStreamEvent;
}

class TaskEventBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(MAX_LISTENERS);
  }

  publish(ownerId: string, event: TaskStreamEvent): void {
    const payload: UserScopedEvent = { ownerId, event };
    this.emitter.emit("task", payload);
  }

  subscribe(onEvent: (payload: UserScopedEvent) => void): () => void {
    if (this.emitter.listenerCount("task") >= MAX_LISTENERS) {
      logger.warn({ event: "task_event_bus.max_listeners" });
    }
    this.emitter.on("task", onEvent);
    return () => this.emitter.off("task", onEvent);
  }

  listenerCount(): number {
    return this.emitter.listenerCount("task");
  }
}

export const taskEvents = new TaskEventBus();
