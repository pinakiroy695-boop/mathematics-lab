import { useState } from 'react';
import { Button, Icon } from '../ui';
import { TutorContext } from '../../tutor/types';
import { TutorPanel } from './TutorPanel';

/**
 * A contextual tutor button that can sit anywhere a question or topic is shown.
 * The panel is a non-blocking side drawer, so the student's answer stays visible
 * and editable while the tutor is open.
 */
export function TutorLauncher({
  context,
  label = 'Ask the tutor',
  size,
  variant = 'ghost',
}: {
  context: TutorContext;
  label?: string;
  size?: 'sm' | 'lg';
  variant?: 'primary' | 'secondary' | 'ghost';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        <Icon name="hint" size={14} /> {label}
      </Button>
      <TutorPanel open={open} context={context} onClose={() => setOpen(false)} />
    </>
  );
}
