import { FormEvent, useId, useState } from 'react';
import { useSendExperienceReply } from '../../../hooks/use-experiences';
import { RecipientReply as Reply } from '../../../services/experience.service';
import { getApiErrorMessage } from '../../../utils/apiError';

export const MAX_REPLY_LENGTH = 280;

interface RecipientReplyProps {
  token: string;
  senderName: string;
  reply: Reply | null | undefined;
  /** Preview mode: works the same on screen but never sends anything. */
  demo?: boolean;
}

/** Lets the recipient send the creator a heart with an optional short thank-you note. */
export default function RecipientReply({ token, senderName, reply: savedReply, demo = false }: RecipientReplyProps) {
  const headingId = useId();
  const noteId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [demoReply, setDemoReply] = useState<Reply | null>(null);
  const reply = demo ? demoReply : savedReply;
  const [message, setMessage] = useState(reply?.message ?? '');
  const [justSent, setJustSent] = useState(false);
  const { mutate: sendReply, isPending, error } = useSendExperienceReply(token);
  const showForm = !reply || isEditing;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (demo) {
      setDemoReply({ message: message.trim() || null, repliedAt: new Date().toISOString() });
      setIsEditing(false);
      setJustSent(true);
      return;
    }
    sendReply(message.trim(), {
      onSuccess: () => {
        setIsEditing(false);
        setJustSent(true);
      },
    });
  };

  return (
    <section className="recipient-reply" aria-labelledby={headingId} data-reveal>
      {showForm ? (
        <form className="recipient-reply-form" onSubmit={handleSubmit}>
          <span className="recipient-reply-heart" aria-hidden="true">♥</span>
          <h2 id={headingId}>Send {senderName} some love</h2>
          <p className="recipient-reply-hint">Let them know how this made you feel. A heart is enough, a note is a bonus.</p>
          <label className="recipient-reply-label" htmlFor={noteId}>Thank-you note (optional)</label>
          <textarea
            id={noteId}
            className="recipient-reply-input"
            value={message}
            maxLength={MAX_REPLY_LENGTH}
            rows={3}
            placeholder={`Thank you, ${senderName}…`}
            onChange={(event) => setMessage(event.target.value)}
          />
          <span className="recipient-reply-count" aria-live="polite">
            {message.length}/{MAX_REPLY_LENGTH}
          </span>
          {error && (
            <p className="recipient-reply-error" role="alert">
              {getApiErrorMessage(error, 'We could not send your reply. Please try again.')}
            </p>
          )}
          <button type="submit" className="recipient-reply-send" disabled={isPending}>
            {isPending ? 'Sending…' : reply ? 'Update my reply ♥' : 'Send love ♥'}
          </button>
        </form>
      ) : (
        <div className={`recipient-reply-sent ${justSent ? 'is-just-sent' : ''}`} role="status">
          <span className="recipient-reply-heart is-filled" aria-hidden="true">♥</span>
          <h2 id={headingId}>Love sent to {senderName}</h2>
          {reply.message && <blockquote className="recipient-reply-quote">“{reply.message}”</blockquote>}
          <p className="recipient-reply-hint">{senderName} will see this on their dashboard.</p>
          <button
            type="button"
            className="recipient-reply-edit"
            onClick={() => {
              setMessage(reply.message ?? '');
              setJustSent(false);
              setIsEditing(true);
            }}
          >
            Edit my note
          </button>
        </div>
      )}
    </section>
  );
}
