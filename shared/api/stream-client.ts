import { sendRequest, type RequestConfig } from './http-client';

export interface StreamEvent {
  eventType: string;
  data: string;
}

const STREAM_CONTENT_TYPE = 'text/event-stream';
const DEFAULT_STREAM_EVENT_TYPE = 'message';
const LINE_BREAK_PATTERN = /\r\n|\r|\n/;

function createStreamEventParser(): (chunk: Uint8Array) => StreamEvent[] {
  const decoder = new TextDecoder();
  let unfinishedLine = '';
  let endsWithCr = false;
  let eventType = '';
  let dataLineList: string[] = [];

  const readField = (line: string): void => {
    const colonIndex = line.indexOf(':');
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
    const value = colonIndex === -1 ? '' : line.slice(colonIndex + 1).replace(/^ /, '');
    if (field === 'event') eventType = value;
    if (field === 'data') dataLineList.push(value);
  };

  const takeEvent = (): StreamEvent | null => {
    const event =
      dataLineList.length === 0
        ? null
        : { eventType: eventType || DEFAULT_STREAM_EVENT_TYPE, data: dataLineList.join('\n') };
    eventType = '';
    dataLineList = [];
    return event;
  };

  return (chunk) => {
    const decoded = decoder.decode(chunk, { stream: true });
    if (decoded === '') return [];
    // CRLF 가 두 조각에 걸치면 앞 조각의 CR 에서 이미 줄을 끝냈으므로 뒤 조각의 LF 는 빈 줄이 아니다
    const text = endsWithCr && decoded.startsWith('\n') ? decoded.slice(1) : decoded;
    endsWithCr = decoded.endsWith('\r');

    const lineList = (unfinishedLine + text).split(LINE_BREAK_PATTERN);
    unfinishedLine = lineList.pop() ?? '';

    const eventList: StreamEvent[] = [];
    for (const line of lineList) {
      if (line !== '') {
        readField(line);
        continue;
      }
      const event = takeEvent();
      if (event !== null) eventList.push(event);
    }
    return eventList;
  };
}

// 서버가 끝내면 반복이 끝나고, 연결이 끊기거나 signal 로 중단하면 던진다. 중단인지는 signal.aborted 로 가른다
async function* open(path: string, config?: RequestConfig): AsyncGenerator<StreamEvent, void, undefined> {
  const res = await sendRequest('GET', path, undefined, config);
  const reader = res.body?.getReader();
  try {
    // 스트림이 아닌 200 은 읽으면 이벤트 없이 정상으로 끝난 것과 가를 수 없다
    if (reader === undefined || !res.headers.get('Content-Type')?.startsWith(STREAM_CONTENT_TYPE)) {
      throw new Error('이벤트 스트림이 아닌 응답을 받았습니다.');
    }
    const parseChunk = createStreamEventParser();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      for (const event of parseChunk(value)) {
        config?.signal?.throwIfAborted();
        yield event;
      }
    }
  } finally {
    // 부르는 쪽이 반복을 먼저 그만두면 읽던 연결이 남으므로 끊는다. 이미 끝난 연결의 실패는 버린다
    void reader?.cancel().catch(() => undefined);
  }
}

export const streamClient = { open };
