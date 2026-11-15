import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api.js'; // O'zingizning api.js faylingiz yo'lini yozing

const RejectOfferPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [offer, setOffer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [rejecting, setRejecting] = useState(false);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    // 1. Sahifa ochilganda ish taklifi ma'lumotlarini olish
    useEffect(() => {
        const fetchOfferDetails = async () => {
            try {
                setLoading(true);
                const response = await api.get(`/job-offers/${id}/`);
                setOffer(response.data);
            } catch (err) {
                // api.js orqali kelgan xatoliklarni ushlash (masalan: 401, 403, 404)
                const errorMsg = err.response?.data?.detail ||
                                 err.response?.data?.message ||
                                 "Ma'lumotlarni yuklashda xatolik yuz berdi.";
                setError(errorMsg);
            } finally {
                setLoading(false);
            }
        };

        fetchOfferDetails();
    }, [id]);

    // 2. Taklifni rad etish funksiyasi
    const handleRejectOffer = async () => {
        try {
            setRejecting(true);
            setError(null);

            const response = await api.post(`/job-offers/${id}/reject/`);

            // Backenddan kelgan muvaffaqiyat xabari: {"message": "Taklif rad etildi."}
            setSuccessMessage(response.data.message || "Taklif rad etildi.");
        } catch (err) {
            // Backenddan kelishi mumkin bo'lgan xatoliklar:
            // {"detail": "Sizda bu taklifni rad etish huquqi yo'q."} yoki {"detail": str(e)}
            const errorMsg = err.response?.data?.detail ||
                             err.response?.data?.message ||
                             "Rad etishda xatolik yuz berdi.";
            setError(errorMsg);
        } finally {
            setRejecting(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', marginTop: '50px', color: '#64748b' }}>
                <p>Yuklanmoqda...</p>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '500px', margin: '50px auto', padding: '30px', background: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontFamily: 'sans-serif', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#38bdf8' }}>Ish Taklifini Rad Etish</h2>

            {/* Xatolik xabarini chiqarish (masalan: {"detail": "..."}) */}
            {error && (
                <div style={{ backgroundColor: '#7f1d1d', color: '#fca5a5', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
                    <strong>Xatolik:</strong> {error}
                </div>
            )}

            {/* Muvaffaqiyat xabarini chiqarish (masalan: {"message": "Taklif rad etildi."}) */}
            {successMessage && (
                <div style={{ backgroundColor: '#064e3b', color: '#6ee7b7', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', textAlign: 'center' }}>
                    <strong>{successMessage}</strong>
                </div>
            )}

            {/* Agar offer ma'lumotlari kelgan bo'lsa ekranga chiqarish */}
            {offer && !successMessage && (
                <div>
                    <div style={{ background: '#0f172a', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #334155' }}>
                        <p style={{ margin: '8px 0' }}><strong>ID:</strong> {offer.id}</p>
                        <p style={{ margin: '8px 0' }}><strong>Restoran:</strong> {offer.restaurant_name}</p>
                        <p style={{ margin: '8px 0' }}><strong>Lavozim:</strong> {offer.job_title}</p>
                        <p style={{ margin: '8px 0' }}><strong>Status:</strong> <span style={{ color: '#facc15' }}>{offer.status}</span></p>
                    </div>

                    <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px', marginBottom: '20px' }} >
                        Haqiqatan ham ushbu ish taklifini rad etmoqchimisiz?
                    </p>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            onClick={handleRejectOffer}
                            disabled={rejecting}
                            style={{ flex: 1, background: '#ef4444', color: '#ffffff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', opacity: rejecting ? 0.7 : 1 }}
                        >
                            {rejecting ? 'Rad etilmoqda...' : 'Ha, Rad Etish'}
                        </button>

                        <button
                            onClick={() => navigate(-1)}
                            style={{ flex: 1, background: '#334155', color: '#f1f5f9', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                            Orqaga
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RejectOfferPage;