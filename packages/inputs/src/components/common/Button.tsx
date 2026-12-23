import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';
import { Button as ShadcnButton } from '../ui/button';

/** `ui/button` with a pointer cursor (Tailwind 4 leaves buttons with the default arrow). */
export const Button = ({ className, ...props }: ComponentProps<typeof ShadcnButton>) => (
   <ShadcnButton className={cn(className, 'cursor-pointer')} {...props} />
);
