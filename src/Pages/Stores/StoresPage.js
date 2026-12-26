import axios from 'axios'
import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

const StoresPage = () => {

    const [stores, setStores] = useState([])
    const [searchParams] = useSearchParams()
    const typeSlug = searchParams.get("type")

    const URL = 'https://talabatak-ebon.vercel.app'
    const navigate = useNavigate()

    // === تصغير الصورة من رابط Cloudinary قبل العرض ===
    const optimizedImage = (url, width = 200) => {
        if (!url || !url.includes('/upload/')) return url
        return url.replace('/upload/', `/upload/w_${width},f_auto,q_auto/`)
    }

    // ============ منطق الفتح / الإغلاق - نفس اللي في Home ============
    const isStoreClosed = (store) => {
        if (!store) return true;

        // 1) لو مغلق يدوي من الزرار في الداش بورد
        if (
            store.isClosed === true ||
            store.closed === true ||
            store.isManuallyClosed === true ||
            store.isOpen === false ||
            store.status === 'closed' ||
            store.isActive === false
        ) return true;

        // 2) لو فيه مواعيد عمل
        const openRaw = store.openingTime || store.openTime || store.openingHour || store.openFrom || store.workingHours?.open || store.workingHours?.start || store.schedule?.open;
        const closeRaw = store.closingTime || store.closeTime || store.closingHour || store.openTo || store.workingHours?.close || store.workingHours?.end || store.schedule?.close;

        if (openRaw && closeRaw) {
            const toMinutes = (t) => {
                if (typeof t === 'number') return t * 60;
                const s = String(t).trim();
                const isPM = /pm/i.test(s);
                const isAM = /am/i.test(s);
                const nums = s.replace(/[^0-9:]/g, '').split(':');
                let h = parseInt(nums[0] || '0', 10);
                const m = parseInt(nums[1] || '0', 10);
                if (isPM && h < 12) h += 12;
                if (isAM && h === 12) h = 0;
                return h * 60 + m;
            };

            const now = new Date();
            const nowMin = now.getHours() * 60 + now.getMinutes();
            const openMin = toMinutes(openRaw);
            const closeMin = toMinutes(closeRaw);

            // لو بيقفل بعد نص الليل زي 11 PM لـ 2 AM
            if (closeMin < openMin) {
                const isOpenNow = nowMin >= openMin || nowMin < closeMin;
                return !isOpenNow;
            }
            const isOpenNow = nowMin >= openMin && nowMin < closeMin;
            return !isOpenNow;
        }

        return false;
    };

    // ============ الترتيب: المفتوح الأول والمغلق تحت ============
    const sortedStores = useMemo(() => {
        return [...stores].sort((a, b) => {
            const aClosed = isStoreClosed(a) ? 1 : 0;
            const bClosed = isStoreClosed(b) ? 1 : 0;
            return aClosed - bClosed;
        });
    }, [stores]);

    const handleStoreClick = (item) => {
        if (isStoreClosed(item)) {
            alert('المتجر مغلق حالياً');
            return;
        }
        navigate(`/store/${item.slug}/products`);
    };

    const getStore = async () => {
        try {
            console.log(typeSlug, "typeSlug");
            const getData = await axios.get(`${URL}/api/store?type=${typeSlug}`, { headers: { "Content-Type": "application/json" } })
            const resData = getData.data.data
            setStores(resData)
            console.log(resData);
        } catch (error) {
            alert("خطأ في جلب البيانات")
        }
    }

    useEffect(() => {
        getStore()
    }, [typeSlug])

    return (
        <div className="bg-white min-vh-100 text-center " dir="rtl">

            {/* التصنيفات المدورة */}
            <div className="d-flex col-12 justify-content-center storesBanner gap-3 overflow-auto px-3 pb-2 hide-scroll py-5">
                <img src='/Images/Banner6.jpg' alt="" />
            </div>

            {/* ليستة المطاعم */}
            <div className="p-3 d-flex align-items-center flex-column gap-4">

                {sortedStores.map((item) => {
                    const closed = isStoreClosed(item);
                    return (
                        <div
                            key={item._id || item.slug}
                            className={`d-flex col-11 col-md-8 gap-3 cardStore ${closed ? 'store-closed' : ''}`}
                            onClick={() => handleStoreClick(item)}
                            style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
                        >
                            <div className="position-relative flex-shrink-0" style={{ width: '90px', height: '90px' }}>
                                <img src={optimizedImage(item.image, 200)} className="w-100 h-100 rounded-3 object-fit-cover" alt={item.name} loading="lazy" />
                                <div className="store-logo">
                                    <img src={optimizedImage(item.image, 200)} className="w-100 h-100 object-fit-contain" alt={item.name} loading="lazy" />
                                </div>
                                <div className="fav-icon">♡</div>
                            </div>
                            <div className="d-flex flex-column justify-content-center">
                                <div className="d-flex align-items-center gap-2">
                                    <h6 className="fw-bold m-0">{item.name}</h6>
                                    {closed
                                        ? <small style={{ color: '#d32f2f', fontWeight: 'bold' }}>• مغلق</small>
                                        : <small style={{ color: '#2e7d32', fontWeight: 'bold' }}>• مفتوح</small>
                                    }
                                </div>
                                <div className="d-flex align-items-center gap-1 small text-secondary mt-1 flex-wrap">
                                    <span className="text-warning">★</span>
                                    <span className="fw-bold text-dark">{item.sold || 5.0}</span>
                                    <span className="text-muted">(1k+)</span>
                                    <span>•</span><span>{item.estimatedDeliveryTime} دقيقة</span><span>•</span>
                                </div>
                            </div>

                            {/* Overlay المغلق */}
                            {closed && (
                                <div className="closed-overlay">
                                    <span className="closed-badge">مغلق</span>
                                </div>
                            )}
                        </div>
                    )
                })}

            </div>
        </div>
    )
}

export default StoresPage



