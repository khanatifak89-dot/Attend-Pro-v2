/**
 * Motion System - Liquid Glass UI
 * Handles press ripples, staggered entrances, and micro-interactions
 * Under 3 KB, vanilla JS, CSP-safe
 */

(function() {
    'use strict';

    // Press ripple effect with origin awareness
    document.addEventListener('pointerdown', function(e) {
        const el = e.target.closest('[data-press]');
        if (!el) return;

        const rect = el.getBoundingClientRect();
        el.style.setProperty('--ox', (e.clientX - rect.left) + 'px');
        el.style.setProperty('--oy', (e.clientY - rect.top) + 'px');
    });

    // Stagger-in animation (once per session)
    function staggerIn(container) {
        if (!container || container.dataset.staggered) return;
        
        const children = Array.from(container.children).slice(0, 8);
        children.forEach((child, i) => {
            child.style.setProperty('--i', i);
        });
        
        container.classList.add('stagger');
        container.dataset.staggered = 'true';
        sessionStorage.setItem('stagger-' + container.id, 'done');
    }

    // Apply stagger on elements with [data-stagger-once] on page load
    function initStagger() {
        document.querySelectorAll('[data-stagger-once]').forEach(container => {
            const storageKey = 'stagger-' + container.id;
            if (!sessionStorage.getItem(storageKey)) {
                staggerIn(container);
            }
        });
    }

    // Bump animation (scale overshoot)
    function bump(el) {
        if (!el || !el.animate) return;
        
        el.animate([
            { transform: 'scale(1)' },
            { transform: 'scale(1.18)' },
            { transform: 'scale(1)' }
        ], {
            duration: 240,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
        });
    }

    // Success checkmark animation
    function animateCheck(el) {
        if (!el || !el.animate) return;
        
        const ring = el.querySelector('.success-ring');
        const icon = el.querySelector('.success-icon');
        
        if (ring) {
            ring.animate([
                { transform: 'scale(0.8)', opacity: 0 },
                { transform: 'scale(1.2)', opacity: 0.3 },
                { transform: 'scale(1)', opacity: 0 }
            ], {
                duration: 400,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
            });
        }
        
        if (icon) {
            icon.animate([
                { transform: 'scale(0) rotate(-12deg)', opacity: 0 },
                { transform: 'scale(1.15) rotate(3deg)', opacity: 1, offset: 0.6 },
                { transform: 'scale(1) rotate(0deg)', opacity: 1 }
            ], {
                duration: 260,
                easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
            });
        }
        
        // Haptic feedback if available
        if (navigator.vibrate) {
            navigator.vibrate(30);
        }
    }

    // Anticipation dip for primary actions
    function anticipate(button, callback) {
        if (!button || !button.animate) {
            if (callback) callback();
            return;
        }
        
        const animation = button.animate([
            { transform: 'translateY(0)' },
            { transform: 'translateY(2px)', offset: 0.4 },
            { transform: 'translateY(-4px)' }
        ], {
            duration: 100,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
        });
        
        animation.onfinish = callback;
    }

    // Interruptible modal/sheet animations
    function openModal(modal, trigger) {
        if (!modal) return;
        
        modal.style.display = 'flex';
        
        // Set transform origin from trigger if provided
        if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const originX = (centerX / window.innerWidth) * 100;
            const originY = (centerY / window.innerHeight) * 100;
            modal.style.transformOrigin = `${originX}% ${originY}%`;
        }
        
        requestAnimationFrame(() => {
            modal.classList.add('show');
        });
    }

    function closeModal(modal) {
        if (!modal) return;
        
        modal.classList.remove('show');
        
        // Wait for transition to complete
        const duration = parseFloat(getComputedStyle(modal).transitionDuration) * 1000;
        setTimeout(() => {
            modal.style.display = 'none';
        }, duration || 200);
    }

    // Export functions to window for use in other scripts
    window.Motion = {
        staggerIn,
        bump,
        animateCheck,
        anticipate,
        openModal,
        closeModal
    };

    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStagger);
    } else {
        initStagger();
    }

})();
