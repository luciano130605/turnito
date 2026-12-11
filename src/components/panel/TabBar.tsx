import { Icon, type IconName } from '../ui/ui';

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/panel', label: 'Agenda', icon: 'cal' },
  { href: '/panel/clientes', label: 'Clientes', icon: 'users' },
  { href: '/panel/mi-pagina', label: 'Mi página', icon: 'link' },
  { href: '/panel/ajustes', label: 'Ajustes', icon: 'gear' },
];

export default function TabBar({ active }: { active: string }) {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-[480px] rounded-t-[30px] bg-white px-2.5 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_-10px_rgb(91_70_200/0.2)]"
    >
      {TABS.map((t) => {
        const on = t.href === active;
        return (
          <a
            key={t.href}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-1 text-[11.5px] ${on ? 'text-lav font-bold' : 'text-[#b0abcb]'}`}
          >
            <Icon name={t.icon} className="size-[22px]" />
            {t.label}
          </a>
        );
      })}
    </nav>
  );
}
