/** @type {import('next').NextConfig} */

const securityHeaders = [
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    },
    { key: 'X-DNS-Prefetch-Control', value: 'on' },
    { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
    {
        key: 'Content-Security-Policy-Report-Only',
        value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: https://rummerlab.com https://physiology.org https://*.cdninstagram.com https://*.bsky.app https://*.microlink.io https://*.youtube.com https://i.ytimg.com https://www.google-analytics.com https://maps.wanderstories.space https://tiles.basemaps.cartocdn.com https://*.basemaps.cartocdn.com",
            "font-src 'self' data: https://tiles.basemaps.cartocdn.com https://*.basemaps.cartocdn.com",
            "connect-src 'self' https://rummerlab.com https://www.google-analytics.com https://*.google-analytics.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https://maps.wanderstories.space https://tiles.basemaps.cartocdn.com https://*.basemaps.cartocdn.com",
            "worker-src 'self' blob:",
            "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
            "frame-ancestors 'none'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ].join('; '),
    },
]

const nextConfig = {
    async headers() {
        return [
            {
                source: '/:path*',
                headers: securityHeaders,
            },
        ]
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'rummerlab.com',
                pathname: '/images/**',
            },
            {
                protocol: 'https',
                hostname: 'physiology.org',
                pathname: '/images/**',
            },
            {
                protocol: 'https',
                hostname: '**.cdninstagram.com',
            },
            {
                protocol: 'https',
                hostname: '**.bsky.app',
            },
            {
                protocol: 'https',
                hostname: '**.microlink.io',
            },
            {
                protocol: 'https',
                hostname: '**.youtube.com',
            },
            {
                protocol: 'https',
                hostname: 'i.ytimg.com',
            },
        ],
    },
    redirects: async () => [
        {
            source: '/index.html',
            destination: '/',
            permanent: true,
        },
        {
            source: '/about.html',
            destination: '/about',
            permanent: true,
        },
        {
            source: '/about-me.html',
            destination: '/about',
            permanent: true,
        },
        {
            source: '/contact.html',
            destination: '/contact',
            permanent: true,
        },
        {
            source: '/lab.html',
            destination: 'https://rummerlab.com/rummerlab',
            permanent: true,
        },
        {
            source: '/media.html',
            destination: '/media',
            permanent: true,
        },
        {
            source: '/publications.html',
            destination: '/publications',
            permanent: true,
        },
        {
            source: '/collaborators.html',
            destination: '/collaborators',
            permanent: true,
        },
        {
            source: '/research.html',
            destination: '/research',
            permanent: true,
        },
        {
            source: '/research-theme-1.html',
            destination: 'https://rummerlab.com/environmental-stressors',
            permanent: true,
        },
        {
            source: '/research-theme-2.html',
            destination: 'https://rummerlab.com/in-vivo-protocols',
            permanent: true,
        },
        {
            source: '/research-theme-3.html',
            destination: 'https://rummerlab.com/future-environments',
            permanent: true,
        },
        {
            source: '/women-in-science.html',
            destination: '/women-in-science',
            permanent: true,
        },
        {
            source: '/uploads/3/7/2/2/37225593/rummer__bennett_2005.pdf',
            destination: '/files/rummer__bennett_2005.pdf',
            permanent: true,
        },
        {
            source: '/uploads/3/7/2/2/37225593/press_and_media_coverage_4dec.2014.pdf',
            destination: '/files/press_and_media_coverage_4dec.2014.pdf',
            permanent: true,
        },
        {
            source: '/uploads/3/7/2/2/37225593/athena-2-infographic-cti_revised.pdf',
            destination: '/files/athena-2-infographic-cti_revised.pdf',
            permanent: true,
        },
        {
            source: '/uploads/3/7/2/2/37225593/rummer_cv_oct._2014.pdf',
            destination: '/about/cv',
            permanent: true,
        },
        {
            source: '/uploads/3/7/2/2/37225593/rummer_cv_sept._2014.pdf',
            destination: '/about/cv',
            permanent: true,
        },
    ],
    experimental: {
        serverActions: {
            bodySizeLimit: '2mb',
        },
    },
}

module.exports = nextConfig
