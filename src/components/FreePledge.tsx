import Wordmark from './Wordmark';

/**
 * إطار «قطرة حياة منصة مجانية» — نص امير كما كتبه.
 * الآيات والأحاديث مُتحقَّق منها:
 *  المائدة 32 · المائدة 2 · البقرة 245 (quran.ksu.edu.sa)
 *  مسلم 1631 بلفظه «إذا مات الإنسان…» · مسلم 2699 · مسلم 2580 (والبخاري 2442)
 *  «أحب الناس إلى الله أنفعهم للناس»: الطبراني، وصحّحه الألباني (الصحيحة 906)
 */
const AYAT = [
  { text: 'وَمَنْ أَحْيَاهَا فَكَأَنَّمَا أَحْيَا النَّاسَ جَمِيعًا', ref: 'المائدة: ٣٢' },
  { text: 'وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَى وَلَا تَعَاوَنُوا عَلَى الْإِثْمِ وَالْعُدْوَانِ', ref: 'المائدة: ٢' },
  { text: 'مَّن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا فَيُضَاعِفَهُ لَهُ أَضْعَافًا كَثِيرَةً', ref: 'البقرة: ٢٤٥' },
];

const HADITH = [
  { text: 'إذا مات الإنسان انقطع عنه عمله إلا من ثلاثة: إلا من صدقة جارية، أو علم ينتفع به، أو ولد صالح يدعو له', ref: 'رواه مسلم' },
  { text: 'من نفّس عن مؤمن كربة من كرب الدنيا نفّس الله عنه كربة من كرب يوم القيامة', ref: 'رواه مسلم' },
  { text: 'من كان في حاجة أخيه كان الله في حاجته', ref: 'رواه مسلم' },
  { text: 'أحب الناس إلى الله أنفعهم للناس', ref: 'رواه الطبراني، وصحّحه الألباني' },
];

export default function FreePledge() {
  return (
    <section className="qh-pledge" aria-label="قطرة حياة منصة مجانية">
      <div className="qh-pledge__inner">
        <span className="qh-pledge__corner qh-pledge__corner--ts" aria-hidden />
        <span className="qh-pledge__corner qh-pledge__corner--te" aria-hidden />
        <span className="qh-pledge__corner qh-pledge__corner--bs" aria-hidden />
        <span className="qh-pledge__corner qh-pledge__corner--be" aria-hidden />

        <div className="qh-pledge__head">
          <Wordmark />
        </div>
        <div className="qh-pledge__rule" aria-hidden>
          <span />
          <i />
          <span />
        </div>

        <p className="qh-pledge__lead">
          قطرة حياة منصة مجانية بالكامل، ليست مركزاً لبيع الدم، ليست سوقاً، ليست مكاناً يُساوم فيه على حياة إنسان، قطرة حياة هي وسيلة تواصل وربط أسرع بين المتبرعين والمرضى، جسرٌ لا يأخذ أجراً ولا يطلب مقابلاً، فقط يوصل من يملك الحياة بمن يحتاجها، أُطلقت بواسطة <span className="ltr whitespace-nowrap font-semibold">SD GENESIS</span> لتكون صدقةً جاريةً لا ينقطع أجرها ما دام قلبٌ ينبض بسببها، وكل من ساهم فيها له نصيبٌ من كل قطرة دمٍ تُنقذ حياة، من فكّر في الفكرة، من طوّرها، من احتواها، من ساعد على نشرها، من سجّل بياناته حتى وإن لم يتبرع بعد، كلهم شركاء في الأجر، لأن النية سبقت الفعل، والتسجيل أول خطوات العطاء.
        </p>

        <div className="qh-pledge__block qh-pledge__block--ayat">
          {AYAT.map((a, i) => (
            <p key={a.ref}>
              <span className="qh-pledge__intro">{i === 0 ? 'قال الله تعالى:' : 'وقال تعالى:'}</span>{' '}
              <strong className="qh-pledge__ayah">﴿{a.text}﴾</strong> <span className="qh-pledge__ref">[{a.ref}]</span>
            </p>
          ))}
        </div>

        <div className="qh-pledge__block qh-pledge__block--hadith">
          {HADITH.map((h, i) => (
            <p key={h.text}>
              <span className="qh-pledge__intro">{i === 0 ? 'وقال رسول الله ﷺ:' : 'وقال ﷺ:'}</span>{' '}
              <strong className="qh-pledge__hadith">«{h.text}»</strong> <span className="qh-pledge__ref">[{h.ref}]</span>
            </p>
          ))}
        </div>

        <p className="qh-pledge__dua">
          اللهم اجعل قطرة حياة صدقةً جاريةً في ميزان كل من فكّر فيها، وكل من بناها، وكل من نشرها، وكل من سجّل فيها اسمه، وكل من تبرّع بقطرةٍ من دمه، اللهم اكتب لهم جميعاً أجر كل نفسٍ عاشت بسببهم، وأجر كل أمٍ احتضنت طفلها لأن دمهم وصل في الوقت، وأجر كل قلبٍ عاد ينبض لأنهم كانوا هنا، اللهم اجعلها نوراً في قبورهم، وثقلاً في موازينهم، وظلاً لهم يوم لا ظل إلا ظلك، واجزهم عنا وعن كل مريضٍ شُفي بسببهم خير الجزاء، اللهم لا تحرم أحداً منهم الأجر، حتى من سجّل نيّته ولم يتبرع بعد، فإنما الأعمال بالنيات ولكل امرئٍ ما نوى، آمين يا رب العالمين. 🤲
        </p>

        <div className="qh-pledge__sign">
          <p className="qh-pledge__brand">
            قطرة حياة <span aria-hidden>🩸</span>
          </p>
          <p className="qh-pledge__motto">منصة مجانية. ليست للبيع. ليست للشراء. فقط للحياة.</p>
          <p className="qh-pledge__motto">
            أجرنا جميعاً عند الله. <span aria-hidden>🤍</span>
          </p>
        </div>
      </div>
    </section>
  );
}
