import type { ComponentType, CSSProperties, SVGProps } from 'react';
import {
  Activity,
  Add,
  ArrowDown,
  ArrowDown2,
  ArrowLeft,
  ArrowLeft2,
  ArrowRight2,
  ArrowUp,
  Card,
  CloseCircle,
  Copy,
  Data,
  DocumentDownload,
  DollarCircle,
  Edit2,
  ExportSquare,
  Eye,
  EyeSlash,
  Filter as FilterIcon,
  Flash,
  Global,
  Home2,
  ImportSquare,
  InfoCircle,
  Layer,
  Lock,
  LogoutCurve,
  Message,
  Monitor,
  More,
  Profile,
  Profile2User,
  ReceiptText,
  Refresh,
  RotateLeft,
  SearchNormal1,
  Setting2,
  Share,
  ShieldTick,
  TickCircle,
  Trash,
  TrendUp,
  Wallet,
  Warning2,
} from 'iconsax-reactjs';

export type IconsaxVariant = 'Linear' | 'Outline' | 'TwoTone' | 'Bulk' | 'Broken' | 'Bold';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  size?: number | string;
  strokeWidth?: number | string;
  variant?: IconsaxVariant;
}

type IconsaxComponentProps = Omit<SVGProps<SVGSVGElement>, 'color'> & {
  className?: string;
  color?: string;
  size?: number | string;
  style?: CSSProperties;
  variant?: IconsaxVariant;
};

type IconsaxComponent = ComponentType<IconsaxComponentProps>;

const createIcon = (Icon: IconsaxComponent, displayName: string, defaultVariant: IconsaxVariant = 'Linear') => {
  const WrappedIcon = ({
    color = 'currentColor',
    size = 20,
    strokeWidth: _strokeWidth,
    variant = defaultVariant,
    ...props
  }: IconProps) => <Icon color={color} size={size} variant={variant} {...props} />;

  WrappedIcon.displayName = displayName;
  return WrappedIcon;
};

export type LucideIcon = ReturnType<typeof createIcon>;

export const AlertCircle = createIcon(InfoCircle, 'AlertCircle');
export const AlertTriangle = createIcon(Warning2, 'AlertTriangle');
export const ActivityIcon = createIcon(Activity, 'Activity');
export const ArrowDownRightIcon = createIcon(ArrowDown, 'ArrowDownRight');
export const ArrowLeftIcon = createIcon(ArrowLeft, 'ArrowLeft');
export const ArrowUpRightIcon = createIcon(ArrowUp, 'ArrowUpRight');
export const ArrowRight = createIcon(ArrowRight2, 'ArrowRight');
export const Check = createIcon(TickCircle, 'Check');
export const CheckCircle = createIcon(TickCircle, 'CheckCircle');
export const ChevronDown = createIcon(ArrowDown2, 'ChevronDown');
export const ChevronLeft = createIcon(ArrowLeft2, 'ChevronLeft');
export const ChevronRight = createIcon(ArrowRight2, 'ChevronRight');
export const Circle = createIcon(TickCircle, 'Circle');
export const CopyIcon = createIcon(Copy, 'Copy');
export const CreditCard = createIcon(Card, 'CreditCard');
export const DatabaseIcon = createIcon(Data, 'Database');
export const Download = createIcon(DocumentDownload, 'Download');
export const ExternalLink = createIcon(ExportSquare, 'ExternalLink');
export const EyeIcon = createIcon(Eye, 'Eye');
export const EyeOff = createIcon(EyeSlash, 'EyeOff');
export const FileText = createIcon(Message, 'FileText');
export const Filter = createIcon(FilterIcon, 'Filter');
export const MessageIcon = createIcon(Message, 'Message');
export const Globe = createIcon(Global, 'Globe');
export const History = createIcon(Refresh, 'History');
export const Home = createIcon(Home2, 'Home');
export const Layers = createIcon(Layer, 'Layers');
export const LockIcon = createIcon(Lock, 'Lock');
export const LogOut = createIcon(LogoutCurve, 'LogOut');
export const Mail = createIcon(Message, 'Mail');
export const MonitorIcon = createIcon(Monitor, 'Monitor');
export const MoreHorizontal = createIcon(More, 'MoreHorizontal');
export const Pencil = createIcon(Edit2, 'Pencil');
export const Plus = createIcon(Add, 'Plus');
export const Receipt = createIcon(ReceiptText, 'Receipt');
export const RefreshCw = createIcon(Refresh, 'RefreshCw');
export const RotateCcw = createIcon(RotateLeft, 'RotateCcw');
export const Settings = createIcon(Setting2, 'Settings');
export const Search = createIcon(SearchNormal1, 'Search');
export const Share2 = createIcon(Share, 'Share2');
export const Shield = createIcon(ShieldTick, 'Shield');
export const Trash2 = createIcon(Trash, 'Trash2');
export const TrendingUp = createIcon(TrendUp, 'TrendingUp');
export const User = createIcon(Profile, 'User');
export const UserPlus = createIcon(Profile2User, 'UserPlus');
export const Users = createIcon(Profile2User, 'Users');
export const WalletIcon = createIcon(Wallet, 'Wallet');
export const X = createIcon(CloseCircle, 'X');
export const Zap = createIcon(Flash, 'Zap');

export {
  ActivityIcon as Activity,
  ArrowDownRightIcon as ArrowDownRight,
  ArrowLeftIcon as ArrowLeft,
  ArrowUpRightIcon as ArrowUpRight,
  CopyIcon as Copy,
  DatabaseIcon as Database,
  EyeIcon as Eye,
  LockIcon as Lock,
  MessageIcon as Message,
  MonitorIcon as Monitor,
  WalletIcon as Wallet,
};

export const DollarSign = createIcon(DollarCircle, 'DollarSign');
export const Import = createIcon(ImportSquare, 'Import');
export const PairBudgetMark = ({ size = 24, color = 'currentColor', className, style }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} className={className} style={style} aria-hidden="true">
    <path d="M2 4h9l4 4-5 5H2zM22 20h-9l-4-4 5-5h8z" />
  </svg>
);
export const PocketCardIcon = createIcon(Card, 'PocketCardIcon');
