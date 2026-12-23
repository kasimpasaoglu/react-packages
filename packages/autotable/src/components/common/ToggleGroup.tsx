import { ToggleGroupItem as ShadcnToggleGroupItem } from '../ui/toggle-group';
import { cn } from '../../lib/utils';
import type { ComponentProps } from 'react';

export { ToggleGroup } from '../ui/toggle-group';

/**
 * Item of `ui/toggle-group` with a hover that shows it is clickable. In shadcn hover and pressed share one colour and the
 * cursor stays an arrow, so the selected item never reacts and an unselected one looks selected on hover. Here the cursor
 * is a pointer, an unselected item gets a half tone (`muted/50`) and the selected one lightens a bit (`muted/70`). If you
 * style the selected state yourself, give its hover too (`aria-pressed:hover:…`).
 */
export const ToggleGroupItem = ({ className, ...props }: ComponentProps<typeof ShadcnToggleGroupItem>) => (
   <ShadcnToggleGroupItem className={cn('cursor-pointer hover:bg-muted/50 aria-pressed:hover:bg-muted/70', className)} {...props} />
);
