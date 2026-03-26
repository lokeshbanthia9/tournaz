import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  change?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  color,
  change,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        'neo-card p-0 overflow-hidden cursor-pointer group hover:translate-x-1 hover:translate-y-1 transition-transform',
        className
      )}>
      <CardContent className='p-6'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-xs font-black uppercase tracking-widest text-muted-foreground mb-2'>
              {label}
            </p>
            <p className='text-3xl font-black'>{value}</p>
            {change && (
              <div className='flex items-center gap-1 mt-3'>
                <span
                  className={cn(
                    'text-xs font-black',
                    change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                  )}>
                  {change}
                </span>
              </div>
            )}
          </div>
          <div
            className={cn(
              'p-3 neo-border',
              color,
              'group-hover:scale-110 transition-transform'
            )}>
            <Icon size={24} className='text-white' />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
