import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { MouseEvent } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Settings,
  Package,
  ChevronDown,
  ChevronLeft,
  TicketPercent,
  LogOut,
  Shield,
  MessagesSquare,
  BookOpenText,
  CalendarDays,
  Gift,
  Store,
  FileSpreadsheet,
  Share2,
  Banknote,
  PartyPopper,
  Smartphone,
} from 'lucide-react';
import logo from '../../assets/images/logo.svg';

type SidebarProps = {
  /** موبایل: منو باز است */
  mobileOpen?: boolean;
  /** بعد از کلیک روی لینک (بستن دراور موبایل) */
  onNavigate?: () => void;
};

const Sidebar = ({ mobileOpen = false, onNavigate }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [openSubmenus, setOpenSubmenus] = useState<string[]>(['/settings']);

  const toggleSubmenu = (path: string) => {
    setOpenSubmenus((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const handleNav = (e?: MouseEvent) => {
    e?.stopPropagation();
    onNavigate?.();
  };

  const currentRole = (() => {
    try {
      const raw = localStorage.getItem('user');
      const parsed = raw ? (JSON.parse(raw) as { role?: string; permissions?: string[] }) : null;
      return {
        role: parsed?.role ?? null,
        permissions: Array.isArray(parsed?.permissions) ? parsed?.permissions : [],
      };
    } catch {
      return { role: null, permissions: [] as string[] };
    }
  })();

  const canSee = (permission: string) =>
    currentRole.role === 'ADMIN' ||
    (currentRole.role === 'OPERATOR' && currentRole.permissions.includes(permission));

  const menuItems = [
    canSee('REPORTS_VIEW')
      ? {
          name: 'داشبورد',
          icon: LayoutDashboard,
          path: '/dashboard-menu',
          children: [
            { name: 'داشبورد', path: '/' },
            { name: 'گزارش فروش ماهانه', path: '/sales/monthly' },
            { name: 'حساب و تسویهٔ اسنپ‌پی', path: '/sales/snapp-finance' },
          ],
        }
      : { name: 'داشبورد', icon: LayoutDashboard, path: '/' },
    ...(canSee('PRODUCTS_WRITE') ? [{ name: 'محصولات', icon: Package, path: '/products', children: [
      { name: 'لیست محصولات', path: '/products' },
      { name: 'کالکشن‌ها', path: '/products/collections' },
      { name: 'دسته‌بندی‌ها', path: '/products/categories' },
      { name: 'مشخصات', path: '/products/specifications' },
      { name: 'محصولات ناموجود', path: '/products/out-of-stock' },
    ] }] : []),
    ...(canSee('PRODUCTS_WRITE') ? [{ name: 'تقویم محتوا', icon: CalendarDays, path: '/content-calendar' }] : []),
    ...(canSee('ORDERS_READ') ? [{ name: 'سفارشات', icon: ShoppingBag, path: '/orders' }] : []),
    ...(canSee('REPORTS_VIEW')
      ? [{ name: 'ریز فروش', icon: FileSpreadsheet, path: '/sales/detail' }]
      : []),
    ...(canSee('OFFLINE_SALES_WRITE') || canSee('OFFLINE_SALES_READ')
      ? [
          {
            name: 'فروش حضوری/اینستا',
            icon: Store,
            path: '/offline-sales',
            children: [
              { name: 'لیست فروش‌ها', path: '/offline-sales' },
              { name: 'ثبت فروش جدید', path: '/offline-sales/create' },
              { name: 'گزارش فروش دستی', path: '/offline-sales/report' },
            ],
          },
        ]
      : []),
    ...(canSee('DISCOUNTS_WRITE') ? [{ name: 'کدهای تخفیف', icon: TicketPercent, path: '/discount-codes' }] : []),
    ...(canSee('EVENTS_WRITE') ? [{ name: 'رویدادها', icon: PartyPopper, path: '/events' }] : []),
    ...(canSee('DISCOUNTS_WRITE') ? [{ name: 'کدهای ریفرال', icon: Share2, path: '/referral-codes' }] : []),
    ...(canSee('DISCOUNTS_WRITE') ? [{ name: 'درخواست‌های برداشت', icon: Banknote, path: '/wallet-withdrawals' }] : []),
    ...(canSee('USERS_MANAGE')
      ? [
          {
            name: 'کاربران',
            icon: Users,
            path: '/users',
            children: [
              { name: 'لیست کاربران', path: '/users' },
              { name: 'دسته‌بندی مشتریان', path: '/customer-groups' },
            ],
          },
        ]
      : []),
    ...(canSee('LOYALTY_CLUB_MANAGE')
      ? [
          {
            name: 'باشگاه مشتریان',
            icon: Gift,
            path: '/loyalty-club',
            children: [
              { name: 'داشبورد', path: '/loyalty-club/dashboard' },
              { name: 'دسته‌بندی مشتریان', path: '/loyalty-club/segments' },
              { name: 'کدهای تخفیف', path: '/loyalty-club/discount-codes' },
              { name: 'کش‌بک', path: '/loyalty-club/cashback' },
              { name: 'کوپن‌ها', path: '/loyalty-club/coupons' },
              { name: 'اعتبار هدیه و امتیاز', path: '/loyalty-club/credit-points' },
              { name: 'ارزیابی ریزش مشتریان', path: '/loyalty-club/churn-evaluation' },
              { name: 'ارزیابی وفاداری مشتریان', path: '/loyalty-club/loyalty-evaluation' },
              { name: 'گزارش‌ها', path: '/loyalty-club/reports' },
            ],
          },
        ]
      : []),
    ...(canSee('CLOSET_MANAGE')
      ? [
          {
            name: 'اپلیکیشن و کمد دیجیتال',
            icon: Smartphone,
            path: '/closet',
            children: [
              { name: 'داشبورد اپ', path: '/closet' },
              { name: 'لباس‌های کاربران', path: '/closet/items' },
              { name: 'کاربران دارای کمد', path: '/closet/users' },
              { name: 'تنظیمات کمد', path: '/closet/settings' },
            ],
          },
        ]
      : []),
    ...(canSee('CHAT_MANAGE') ? [{ name: 'گفتگو', icon: MessagesSquare, path: '/direct' }] : []),
    ...(canSee('BLOG_MANAGE')
      ? [
          {
            name: 'مجله مد',
            icon: BookOpenText,
            path: '/blog',
            children: [
              { name: 'پست‌ها', path: '/blog/posts' },
              { name: 'دسته‌بندی‌ها', path: '/blog/categories' },
            ],
          },
        ]
      : []),
    ...(currentRole.role === 'ADMIN'
      ? [{ name: 'مدیریت نقش‌ها', icon: Shield, path: '/roles' }]
      : []),
    {
      name: 'تنظیمات',
      icon: Settings,
      path: '/settings',
      children: [
        { name: 'پروفایل کاربری', path: '/settings/profile' },
        { name: 'امنیت و رمز عبور', path: '/settings/security' },
        ...(canSee('SITE_SETTINGS_MANAGE')
          ? [{ name: 'تنظیمات سایت', path: '/settings/site' }]
          : []),
      ],
    },
  ];

  return (
    <aside
      className={`fixed right-0 top-0 z-50 h-dvh w-[min(18rem,88vw)] overflow-y-auto overscroll-contain border-l border-zafting-accent/10 bg-white/95 backdrop-blur-md shadow-xl transition-transform duration-200 ease-out lg:shadow-none lg:bg-white/50 ${
        mobileOpen ? 'translate-x-0' : 'translate-x-full'
      } lg:translate-x-0`}
    >
      <div className="flex flex-col items-center gap-2 border-b border-zafting-accent/10 p-4 sm:p-6">
        <img src={logo} alt="Divine Style Logo" className="h-10 w-10 sm:h-12 sm:w-12" />
        <h1 className="text-center text-base font-bold font-serif text-zafting-accent sm:text-xl">
          Divine Style Admin
        </h1>
      </div>
      <nav className="mt-4 px-3 sm:mt-6 sm:px-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = item.children && item.children.length > 0;
            const matchesChild = hasChildren
              ? item.children!.some((c) =>
                  c.path === '/' ? location.pathname === '/' : location.pathname.startsWith(c.path),
                )
              : false;
            const isSubmenuOpen = openSubmenus.includes(item.path) || matchesChild;
            const isActive =
              location.pathname === item.path ||
              (hasChildren && location.pathname.startsWith(item.path)) ||
              matchesChild;

            return (
              <li key={item.path}>
                <div
                  className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-zafting-accent text-white shadow-md'
                      : 'text-zafting-text hover:bg-zafting-accent/10'
                  }`}
                  onClick={() => {
                    if (hasChildren) {
                      toggleSubmenu(item.path);
                    }
                  }}
                >
                  <Link
                    to={hasChildren ? '#' : item.path}
                    className="flex flex-1 items-center gap-3"
                    onClick={(e) => {
                      if (hasChildren) e.preventDefault();
                      else handleNav(e);
                    }}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                  {hasChildren && (
                    <span className="opacity-70">
                      {isSubmenuOpen ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronLeft size={16} />
                      )}
                    </span>
                  )}
                </div>

                {hasChildren && isSubmenuOpen && (
                  <ul className="mr-4 mt-2 space-y-1 border-r border-zafting-accent/10 pr-3">
                    {item.children.map((child) => (
                      <li key={child.path}>
                        <Link
                          to={child.path}
                          onClick={handleNav}
                          className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                            location.pathname === child.path
                              ? 'bg-zafting-accent/10 text-zafting-accent font-bold'
                              : 'text-gray-500 hover:text-zafting-text'
                          }`}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 px-3 pb-6 sm:px-4">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            localStorage.clear();
            navigate('/login', { replace: true });
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors border border-red-200 text-red-600 hover:bg-red-50"
        >
          <LogOut size={18} />
          <span className="font-medium">خروج از حساب</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
