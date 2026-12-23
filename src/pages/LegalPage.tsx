import { useEffect } from 'react';
import { updateDocumentMeta } from '../utils/format';

interface LegalPageProps {
  type:
    | 'sss'
    | 'kvkk'
    | 'gizlilik'
    | 'mesafeli-satis'
    | 'on-bilgilendirme'
    | 'iade-kosullari'
    | 'cerez-politikasi';
}

const CONTENT: Record<LegalPageProps['type'], { title: string; sections: { h: string; p: string }[] }> = {
  sss: {
    title: 'Sıkça Sorulan Sorular',
    sections: [
      { h: 'Ham bal neden kristalleşir?', p: 'Pastörize edilmemiş ve ince filtrasyon uygulanmamış ham bal, çiçek kaynağına ve ortam sıcaklığına bağlı olarak zamanla doğal biçimde kristalleşebilir. Bu durum bozulma belirtisi değildir.' },
      { h: 'Siparişler nasıl paketlenir?', p: 'Cam kavanozlarımız darbeye dayanıklı özel seperatörlü kutularda gönderilir. Arı sütü gibi hassas ürünlerde ısı yalıtımlı soğuk zincir paketleme kullanılır.' },
      { h: 'Analiz raporlarına nasıl ulaşırım?', p: 'Kavanozun üzerindeki parti numarasını Analiz Raporları sayfasında veya ürün detay sekmesinde sorgulayabilirsiniz.' },
      { h: 'Ödeme yöntemleri nelerdir?', p: 'Havale/EFT, kapıda ödeme ve canlı entegrasyona hazır kart ödeme akışı sunulmaktadır. Canlı sağlayıcı anahtarları girilene kadar kart seçeneği demo modunda çalışır.' },
    ],
  },
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    sections: [
      { h: 'Veri Sorumlusu', p: 'Kovan & Öz, 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında sipariş, teslimat, faturalandırma ve müşteri desteği süreçleri için paylaştığınız kişisel verileri yalnızca ilgili amaçlarla işler.' },
      { h: 'Haklarınız', p: 'KVKK madde 11 uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme, düzeltme, silme ve itiraz etme haklarınızı destek@kovanoz.com üzerinden kullanabilirsiniz.' },
    ],
  },
  gizlilik: {
    title: 'Gizlilik Politikası',
    sections: [
      { h: 'Veri Güvenliği', p: 'Hesap ve sipariş verileriniz güvenli kimlik doğrulama ve kullanıcıya özel erişim kurallarıyla korunur. Kullanıcılar yalnızca kendi siparişlerini ve adreslerini görüntüleyebilir.' },
    ],
  },
  'mesafeli-satis': {
    title: 'Mesafeli Satış Sözleşmesi',
    sections: [
      { h: 'Sözleşmenin Konusu', p: 'Bu sözleşme, alıcının Kovan & Öz internet mağazasından elektronik ortamda sipariş verdiği gıda ve arı ürünlerinin satışı ve teslimine ilişkin tarafların hak ve yükümlülüklerini düzenler.' },
      { h: 'Gıda Mevzuatı Uyarısı', p: 'Satışı yapılan tüm ürünler gıda veya gıda bileşeni niteliğindedir; hastalıkların önlenmesi, iyileştirilmesi veya tedavisi amacıyla tanıtılmaz ve satılmaz.' },
    ],
  },
  'on-bilgilendirme': {
    title: 'Ön Bilgilendirme Formu',
    sections: [
      { h: 'Temel Bilgiler', p: 'Sipariş tutarı, kargo ücreti ve varsa uygulanan indirimler ödeme onayı öncesinde açıkça gösterilir. Teslimat süresi onaydan itibaren yasal süre içinde gerçekleştirilir.' },
    ],
  },
  'iade-kosullari': {
    title: 'İade ve Teslimat Koşulları',
    sections: [
      { h: 'Hasarlı Teslimat', p: 'Kargo teslimi sırasında kırılma veya sızıntı fark edilmesi halinde tutanak tutturarak veya fotoğraf ileterek destek ekibimize ulaşabilirsiniz.' },
      { h: 'Cayma Hakkı', p: 'Ambalajı açılmamış, hijyen bandı bozulmamış ve bozulma riski taşımayan ürünlerde yasal mevzuat kapsamında iade talebi oluşturulabilir.' },
    ],
  },
  'cerez-politikasi': {
    title: 'Çerez Politikası',
    sections: [
      { h: 'Zorunlu Çerezler ve Yerel Depolama', p: 'Alışveriş sepetinizi, favorilerinizi ve oturum durumunuzu koruyabilmek için tarayıcı yerel depolaması ve zorunlu çerezler kullanılır.' },
    ],
  },
};

export function LegalPage({ type }: LegalPageProps) {
  const doc = CONTENT[type];

  useEffect(() => {
    updateDocumentMeta(`${doc.title} | Kovan & Öz`, `${doc.title} bilgilendirme metni.`);
  }, [doc.title]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-6">
      <h1 className="font-headline text-[30px] sm:text-[38px] font-semibold text-light-on-surface border-b border-light-outline-variant pb-4">
        {doc.title}
      </h1>
      <div className="flex flex-col gap-6">
        {doc.sections.map((sec) => (
          <section key={sec.h} className="flex flex-col gap-2">
            <h2 className="font-title text-base font-semibold text-light-on-surface">{sec.h}</h2>
            <p className="font-body text-sm leading-[24px] text-light-on-surface-variant">{sec.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
