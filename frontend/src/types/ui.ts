import { ReactNode, ComponentType } from 'react'

// Base Component Props
export interface BaseComponentProps {
  className?: string
  children?: ReactNode
  id?: string
  'data-testid'?: string
}

// Button Component Types
export interface ButtonProps extends BaseComponentProps {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'outline' | 'error' | 'warning' | 'success'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  loading?: boolean
  disabled?: boolean
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  fullWidth?: boolean
  startIcon?: ComponentType<{ className?: string }>
  endIcon?: ComponentType<{ className?: string }>
}

// Input Component Types
export interface InputProps extends BaseComponentProps {
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search'
  placeholder?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onBlur?: () => void
  onFocus?: () => void
  error?: string
  disabled?: boolean
  required?: boolean
  readOnly?: boolean
  autoComplete?: string
  maxLength?: number
  minLength?: number
  pattern?: string
  startIcon?: ComponentType<{ className?: string }>
  endIcon?: ComponentType<{ className?: string }>
}

// Modal Component Types
export interface ModalProps extends BaseComponentProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  closeOnOverlayClick?: boolean
  closeOnEscape?: boolean
  showCloseButton?: boolean
}

// Toast Types
export interface ToastOptions {
  type?: 'success' | 'error' | 'warning' | 'info'
  duration?: number
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
  dismissible?: boolean
}

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  duration: number
  dismissible: boolean
}

// Loading State Types
export interface LoadingState {
  isLoading: boolean
  message?: string
  progress?: number
}

// Error State Types
export interface ErrorState {
  hasError: boolean
  message?: string
  code?: string
  retry?: () => void
}

// Navigation Types
export interface NavItem {
  label: string
  href: string
  icon?: ComponentType<{ className?: string }>
  badge?: string | number
  children?: NavItem[]
  isActive?: boolean
  disabled?: boolean
}

export interface BreadcrumbItem {
  label: string
  href?: string
  isActive?: boolean
}

// Table Types
export interface TableColumn<T = unknown> {
  key: string
  label: string
  sortable?: boolean
  width?: string | number
  align?: 'left' | 'center' | 'right'
  render?: (value: unknown, row: T) => ReactNode
}

export interface TableProps<T = unknown> {
  columns: TableColumn<T>[]
  data: T[]
  loading?: boolean
  error?: string
  onSort?: (column: string, direction: 'asc' | 'desc') => void
  sortColumn?: string
  sortDirection?: 'asc' | 'desc'
  onRowClick?: (row: T) => void
  selectable?: boolean
  selectedRows?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
  emptyMessage?: string
}

// Pagination Types
export interface PaginationProps {
  currentPage: number
  totalPages: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  showPageSizeSelector?: boolean
  pageSizeOptions?: number[]
}

// Form Types
export interface FormFieldProps extends BaseComponentProps {
  label?: string
  error?: string
  required?: boolean
  helpText?: string
}

export interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

export interface SelectProps extends BaseComponentProps {
  options: SelectOption[]
  value?: string | number
  defaultValue?: string | number
  onChange?: (value: string | number) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string
  multiple?: boolean
  searchable?: boolean
}

// File Upload Types
export interface FileUploadProps extends BaseComponentProps {
  accept?: string
  multiple?: boolean
  maxSize?: number
  onFileSelect: (files: File[]) => void
  onError?: (error: string) => void
  disabled?: boolean
  loading?: boolean
  progress?: number
}

// Theme Types
export type Theme = 'light' | 'dark' | 'system'

export interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  isDark: boolean
}

// Layout Types
export interface LayoutProps extends BaseComponentProps {
  sidebar?: ReactNode
  header?: ReactNode
  footer?: ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

// Sidebar Types
export interface SidebarProps extends BaseComponentProps {
  isCollapsed?: boolean
  onToggle?: () => void
  items: NavItem[]
  currentPath: string
}

// Header Types
export interface HeaderProps extends BaseComponentProps {
  title?: string
  subtitle?: string
  actions?: ReactNode
  breadcrumbs?: BreadcrumbItem[]
}

// Card Types
export interface CardProps extends BaseComponentProps {
  title?: string
  subtitle?: string
  actions?: ReactNode
  padding?: 'none' | 'sm' | 'md' | 'lg'
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
}

// Badge Types
export interface BadgeProps extends BaseComponentProps {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'
  size?: 'sm' | 'md' | 'lg'
  dot?: boolean
}

// Avatar Types
export interface AvatarProps extends BaseComponentProps {
  src?: string
  alt?: string
  name?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  shape?: 'circle' | 'square'
  fallbackColor?: string
}

// Progress Types
export interface ProgressProps extends BaseComponentProps {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error'
  showLabel?: boolean
  animated?: boolean
}

// Skeleton Types
export interface SkeletonProps extends BaseComponentProps {
  width?: string | number
  height?: string | number
  shape?: 'rectangle' | 'circle'
  animated?: boolean
}

// Dropdown Types
export interface DropdownItem {
  key: string
  label: string
  icon?: ComponentType<{ className?: string }>
  disabled?: boolean
  danger?: boolean
  onClick?: () => void
}

export interface DropdownProps extends BaseComponentProps {
  trigger: ReactNode
  items: DropdownItem[]
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
  closeOnClick?: boolean
}
