import { createMemo, mapArray, For } from "solid-js"
import { checksum } from "@opencode/util/encode"
import { Accordion } from "@opencode/ui/accordion"
import { StickyAccordionHeader } from "@opencode/ui/sticky-accordion-header"
import { Icon } from "@opencode/ui/icon"
import { File } from "@opencode/session-ui/file"
import type { SessionMessageInfo } from "@opencode/client/promise"
import type { BuiltinDiagnostic } from "@opencode/plugin/gui/builtin"

type Entry =
  | { kind: "message"; key: string; value: SessionMessageInfo }
  | { kind: "client"; key: string; value: BuiltinDiagnostic }

/** Client snapshots share the raw log's presentation, not its durable message storage. */
export function RawMessages(props: {
  messages: readonly SessionMessageInfo[]
  activity: readonly BuiltinDiagnostic[]
  time(value: number | undefined): string
  onRendered(): void
}) {
  const messages = mapArray(
    () => props.messages,
    (value) => ({ kind: "message" as const, key: "message:" + value.id, value }),
  )

  const activity = mapArray(
    () => props.activity,
    (value) => ({ kind: "client" as const, key: "client:" + value.id, value }),
  )

  // Stable sorting keeps source order on timestamp ties; a message precedes client activity at the same instant.
  const entries = createMemo(() => [...messages(), ...activity()].sort((a, b) => created(a) - created(b)))

  return (
    <Accordion multiple>
      <For each={entries()}>
        {(entry) => (
          <Accordion.Item value={entry.key}>
            <StickyAccordionHeader>
              <Accordion.Trigger>
                <div class="flex items-center justify-between gap-2 w-full">
                  <div class="min-w-0 truncate">
                    {entry.value.type} <span class="text-text-base">• {entry.value.id}</span>
                  </div>
                  <div class="flex items-center gap-3">
                    <div class="shrink-0 text-12-regular text-text-weak">{props.time(created(entry))}</div>
                    <Icon name="chevron-grabber-vertical" class="shrink-0 text-text-weak" />
                  </div>
                </div>
              </Accordion.Trigger>
            </StickyAccordionHeader>
            <Accordion.Content class="bg-background-base">
              <div class="p-3">
                <RawContent entry={entry.value} onRendered={props.onRendered} />
              </div>
            </Accordion.Content>
          </Accordion.Item>
        )}
      </For>
    </Accordion>
  )
}

function created(entry: Entry) {
  return entry.kind === "message" ? entry.value.time.created : entry.value.time
}

function RawContent(props: { entry: SessionMessageInfo | BuiltinDiagnostic; onRendered(): void }) {
  const file = createMemo(() => {
    const contents = JSON.stringify(props.entry, null, 2)

    return {
      name: `${props.entry.type}-${props.entry.id}.json`,
      contents,
      cacheKey: checksum(contents),
    }
  })

  return <File mode="text" file={file()} overflow="wrap" class="select-text" onRendered={props.onRendered} />
}
