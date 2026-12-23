import { Button } from '@kasimpasaoglu/react-inputs/internal';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { useDataGridConfig } from '../../lib/config';
import type { RowAction } from './types';

type DataGridRowActionsProps = {
   actions: readonly RowAction[];
};

/**
 * Actions cell: one button that opens a menu. Empty without actions. Keeping the click from the row is the job of the
 * cell (React events bubble to the row even though the menu is in a portal).
 */
export const DataGridRowActions = ({ actions }: DataGridRowActionsProps) => {
   const { locale, icons } = useDataGridConfig();
   if (actions.length === 0) return null;

   return (
      <DropdownMenu>
         <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={locale.grid.actions} title={locale.grid.actions} />}>
            <icons.more />
         </DropdownMenuTrigger>
         <DropdownMenuContent align="end" className="min-w-40 bg-card">
            <DropdownMenuGroup>
               {actions.map(({ label, icon: Icon, onSelect, variant, disabled }) => (
                  <DropdownMenuItem
                     key={label}
                     variant={variant}
                     disabled={disabled}
                     onClick={onSelect}
                     className={disabled ? 'cursor-not-allowed!' : 'cursor-pointer'}
                  >
                     {Icon && <Icon />}
                     {label}
                  </DropdownMenuItem>
               ))}
            </DropdownMenuGroup>
         </DropdownMenuContent>
      </DropdownMenu>
   );
};
