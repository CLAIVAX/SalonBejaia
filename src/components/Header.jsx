import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';


const Header = ({ title, date, variant = 'default' }) => {
    const { t, i18n } = useTranslation();

    const changeLanguage = (lng) => {
        i18n.changeLanguage(lng);
        document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = lng;
    };

    // Ensure direction is set on initial load
    useEffect(() => {
        document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    }, [i18n.language]);
    if (variant === 'exhibitions') {
        return (
            <header className="bg-white shadow-sm border-b border-gray-200 font-sans pb-4">
                {/* Top Bar: Official Republic Header */}
                <div className={`bg-[#006837] text-white text-center py-2 font-bold leading-relaxed tracking-wide mb-4 ${i18n.language === 'ar' ? 'text-sm md:text-base font-arabic' : 'text-[10px] md:text-xs'}`}>
                    <p>{t('official_header.republic')}</p>
                    <p>{t('official_header.ministry')}</p>
                    <p>{t('official_header.caci')}</p>
                    <p>{t('official_header.wilaya')}</p>
                    {/* Language Switcher - Absolute Top Right */}
                    <div className="absolute top-2 right-4 flex gap-2 text-[10px] font-bold z-50">
                        <button onClick={() => changeLanguage('fr')} className={`hover:text-amber-300 transition-colors ${i18n.language === 'fr' ? 'text-amber-400 underline' : 'text-white'}`}>FR</button>
                        <span className="text-white/50">|</span>
                        <button onClick={() => changeLanguage('en')} className={`hover:text-amber-300 transition-colors ${i18n.language === 'en' ? 'text-amber-400 underline' : 'text-white'}`}>EN</button>
                        <span className="text-white/50">|</span>
                        <button onClick={() => changeLanguage('ar')} className={`hover:text-amber-300 transition-colors ${i18n.language === 'ar' ? 'text-amber-400 underline' : 'text-white'}`}>AR</button>
                    </div>
                </div>
                <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Left Logos: CCI + Commerce */}
                    <div className="flex items-center gap-4 md:gap-6">
                        <img src="/Logo.png" alt="CCI Soummam" className="h-16 md:h-20 w-auto object-contain" />
                        <img src="/logos/commerce.jpg" alt="Direction Commerce" className="h-16 md:h-20 w-auto object-contain" onError={(e) => e.target.style.display = 'none'} />
                    </div>

                    {/* Center Text */}
                    <div className="text-center flex-1 order-first md:order-none mb-4 md:mb-0">
                        {/* Titles */}
                        <div>
                            <h1 className="text-xl md:text-3xl font-extrabold text-[#006837] mb-2 leading-tight px-4">
                                {t('header.title')}
                            </h1>
                            <p className="text-base md:text-lg font-bold text-[#C59D5F] mt-0">
                                {t('header.date')}
                            </p>
                        </div>
                    </div>

                    {/* Right Logos: Agriculture + CREA + Industry */}
                    <div className="flex items-center gap-4 md:gap-6">
                        <img src="/logos/agriculture.jpg" alt="Agriculture" className="h-16 md:h-20 w-auto object-contain" onError={(e) => e.target.style.display = 'none'} />
                        <img src="/logos/crea.jpg" alt="CREA" className="h-14 md:h-16 w-auto object-contain" onError={(e) => e.target.style.display = 'none'} />
                        <img src="/logos/industry.png" alt="Industrie" className="h-14 md:h-16 w-auto object-contain" onError={(e) => e.target.style.display = 'none'} />
                    </div>
                </div>
            </header>
        );
    }

    return (
        <header className="bg-white shadow-sm border-b border-gray-200 font-sans">
            {/* Top Bar: Official Republic Header */}
            <div className={`bg-[#006837] text-white text-center py-2 font-bold leading-relaxed tracking-wide ${i18n.language === 'ar' ? 'text-sm md:text-base font-arabic' : 'text-[10px] md:text-xs'}`}>
                <p>{t('official_header.republic')}</p>
                <p>{t('official_header.ministry')}</p>
                <p>{t('official_header.caci')}</p>
                <p>{t('official_header.wilaya')}</p>
            </div>

            <div className="container mx-auto px-4 py-4 relative flex flex-col md:block">
                {/* Logo Section - Absolute Left on Desktop */}
                <div className="flex items-center justify-center md:absolute md:left-4 md:top-2 gap-3 text-left mb-4 md:mb-0">
                    <img
                        src="/Logo.png"
                        alt="CCISB Logo"
                        className="h-16 w-auto object-contain"
                        onError={(e) => e.target.style.display = 'none'}
                    />
                    <div className="flex flex-col leading-none">
                        <span className="text-xl font-bold text-[#006837] tracking-tighter">CCI SOUMMAM</span>
                        <span className="text-xl font-bold text-[#006837] tracking-tighter">BÉJAÏA</span>
                    </div>
                </div>

                {/* Event Title Section (Centered) */}
                <div className="text-center w-full pt-1">
                    <h1 className="text-xl md:text-2xl font-extrabold text-[#006837] mb-1 leading-tight px-4">
                        {t('header.title')}
                    </h1>
                    <p className="text-base md:text-lg font-bold text-[#C59D5F] mt-0">
                        {t('header.date')}
                    </p>
                </div>
                {/* Language Switcher */}
                <div className="flex gap-2 text-xs font-semibold absolute top-4 right-4">
                    <button onClick={() => changeLanguage('fr')} className={`hover:text-primary ${i18n.language === 'fr' ? 'text-primary' : 'text-gray-500'}`}>FR</button>
                    <span className="text-gray-300">|</span>
                    <button onClick={() => changeLanguage('en')} className={`hover:text-primary ${i18n.language === 'en' ? 'text-primary' : 'text-gray-500'}`}>EN</button>
                    <span className="text-gray-300">|</span>
                    <button onClick={() => changeLanguage('ar')} className={`hover:text-primary ${i18n.language === 'ar' ? 'text-primary' : 'text-gray-500'}`}>AR</button>
                </div>
            </div>
        </header >
    );
};

export default Header;
