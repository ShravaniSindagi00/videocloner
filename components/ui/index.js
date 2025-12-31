// UI Component Library - Central Export
// Import these components for consistent UI across the app

export { default as Button } from './Button';
export { default as Card } from './Card';
export { default as Input } from './Input';
export { default as Badge } from './Badge';
export { default as Modal, ModalFooter } from './Modal';
export { default as Skeleton, SkeletonCard } from './Skeleton';
export { default as Tooltip, InfoTip } from './Tooltip';
export { default as Toast, ToastContainer, useToast, showToast } from './Toast';
export { default as ScoreGauge } from './ScoreGauge';

// Usage Examples:
// import { Button, Card, Badge, Tooltip, useToast } from '@/components/ui';
//
// <Button variant="primary" loading>Save</Button>
// <Card hoverable padding="default">Content</Card>
// <Badge variant="success" dot>Active</Badge>
// <Tooltip content="Helpful tip">Hover me</Tooltip>
// 
// const { toast, success, error } = useToast();
// success('Saved!', 'Your changes have been saved.');
