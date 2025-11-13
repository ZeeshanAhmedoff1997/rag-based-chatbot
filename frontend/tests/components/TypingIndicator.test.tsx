import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import TypingIndicator from '@/components/Chat/TypingIndicator';

describe('TypingIndicator', () => {
  it('should render three dots', () => {
    const { container } = render(<TypingIndicator />);
    const dots = container.querySelectorAll('.animate-bounce');
    expect(dots).toHaveLength(3);
  });

  it('should have proper styling', () => {
    const { container } = render(<TypingIndicator />);
    const wrapper = container.querySelector('span');
    
    expect(wrapper).toHaveClass('inline-flex');
    expect(wrapper).toHaveClass('items-center');
  });

  it('should render dots with different animation delays', () => {
    const { container } = render(<TypingIndicator />);
    const dots = container.querySelectorAll('.animate-bounce');
    
    // Check that dots have different animation delays
    expect(dots[0]).toHaveStyle({ animationDelay: '0ms' });
    expect(dots[1]).toHaveStyle({ animationDelay: '150ms' });
    expect(dots[2]).toHaveStyle({ animationDelay: '300ms' });
  });

  it('should be accessible', () => {
    const { container } = render(<TypingIndicator />);
    const wrapper = container.querySelector('span');
    // The component should have an aria-label for accessibility
    expect(wrapper).toHaveAttribute('aria-label', 'Assistant is typing');
  });
});

