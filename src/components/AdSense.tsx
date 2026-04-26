'use client';

import { useEffect, useRef } from 'react';

interface AdSenseProps {
    adSlot: string;
    adClient?: string;
    style?: React.CSSProperties;
    className?: string;
}

export default function AdSense({
    adSlot,
    adClient,
    style,
    className = ''
}: AdSenseProps) {
    const isLoaded = useRef(false);

    // Resolve the ad client from props or env
    const resolvedClient = adClient || process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';

    useEffect(() => {
        // Only attempt to load ads once and only if we have a real client ID
        if (isLoaded.current || !resolvedClient || resolvedClient.includes('XXXX')) return;
        isLoaded.current = true;

        const timer = setTimeout(() => {
            try {
                const adsbygoogle = (window as unknown as Record<string, unknown>).adsbygoogle as unknown[];
                if (adsbygoogle) {
                    adsbygoogle.push({});
                }
            } catch {
                // Silently fail — ads won't load without valid publisher IDs
            }
        }, 100);

        return () => clearTimeout(timer);
    }, [resolvedClient]);

    // Show placeholder in dev mode / when no real ad client is configured
    if (!resolvedClient || resolvedClient.includes('XXXX')) {
        return (
            <div className={`ad-container ${className}`} style={style}>
                <div className="w-full min-h-[250px] flex items-center justify-center border border-dashed border-slate-600/50 rounded-lg bg-slate-800/20">
                    <div className="text-center">
                        <div className="text-slate-600 text-xs font-medium mb-1">AD SPACE</div>
                        <div className="text-slate-700 text-[10px]">Google AdSense</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`ad-container ${className}`} style={style}>
            <ins
                className="adsbygoogle"
                style={{ display: 'block', width: '100%', minHeight: '250px', ...style }}
                data-ad-client={resolvedClient}
                data-ad-slot={adSlot}
                data-ad-format="auto"
                data-full-width-responsive="true"
            />
        </div>
    );
}
