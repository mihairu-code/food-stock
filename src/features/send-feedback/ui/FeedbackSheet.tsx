import { useState } from 'react'
import { backend, type NewFeedback } from '@/shared/api'
import { useT, type MessageKey } from '@/shared/i18n'
import { closeSheet, FormSheet, TextField } from '@/shared/ui'
import { useSendFeedback } from '../api/useSendFeedback'
import { useFeedbackContext } from '../model/useFeedbackContext'

/** Те же пределы проверяет база (миграция 0014). */
const MESSAGE_MAX = 1000
const CONTACT_MAX = 100

type FeedbackKind = NewFeedback['kind']

const KINDS: Record<FeedbackKind, { label: MessageKey; placeholder: MessageKey }> = {
  bug: { label: 'feedback.kindBug', placeholder: 'feedback.messageBug' },
  idea: { label: 'feedback.kindIdea', placeholder: 'feedback.messageIdea' },
}

/**
 * Отзыв автору: ошибка (по умолчанию) или идея, текст, по желанию контакт. Снимок
 * служебных сведений виден перед отправкой — человек знает, что уйдёт вместе с текстом.
 * Шторка закрывается, только когда отзыв дошёл: при ошибке текст остаётся на месте.
 */
export function FeedbackSheet() {
  const t = useT()
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const context = useFeedbackContext()
  const send = useSendFeedback()
  const text = message.trim()

  function sendFeedback() {
    if (!text || send.isPending) return
    send.mutate(
      { kind, message: text, contact: contact.trim() || null, context },
      { onSuccess: (result) => result === 'sent' && closeSheet() },
    )
  }

  return (
    <FormSheet
      title={t('feedback.title')}
      description={backend.mode === 'local' ? `${t('feedback.text')} ${t('feedback.demoNote')}` : t('feedback.text')}
      submitLabel={t(send.isPending ? 'feedback.sending' : 'feedback.send')}
      disabled={!text || send.isPending}
      onSubmit={sendFeedback}
    >
      <div className="field">
        <span className="field-label" id="feedback-kind-label">
          {t('feedback.kind')}
        </span>
        <div className="chips" role="radiogroup" aria-labelledby="feedback-kind-label">
          {(Object.keys(KINDS) as FeedbackKind[]).map((option) => (
            <button
              key={option}
              className="chip"
              type="button"
              role="radio"
              aria-checked={option === kind}
              // Нажатие не забирает фокус у поля ввода: клавиатура остаётся на месте.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setKind(option)}
            >
              {t(KINDS[option].label)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="feedback-message">{t('feedback.message')}</label>
        <textarea
          id="feedback-message"
          rows={5}
          maxLength={MESSAGE_MAX}
          value={message}
          placeholder={t(KINDS[kind].placeholder)}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      <TextField
        id="feedback-contact"
        label={t('feedback.contact')}
        maxLength={CONTACT_MAX}
        value={contact}
        placeholder={t('feedback.contactPlaceholder')}
        onChange={setContact}
      />
      <details className="feedback-context">
        <summary>{t('feedback.context')}</summary>
        <p>{t('feedback.contextText')}</p>
        <dl>
          {Object.entries(context).map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value === null ? '—' : String(value)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </FormSheet>
  )
}
