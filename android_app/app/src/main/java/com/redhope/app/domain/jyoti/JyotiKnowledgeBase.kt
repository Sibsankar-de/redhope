package com.redhope.app.domain.jyoti

import com.redhope.app.domain.model.JyotiLanguage

object JyotiKnowledgeBase {

    fun welcomeMessage(language: JyotiLanguage, userName: String): String {
        val greetingName = userName.trim().ifBlank { "there" }
        return when (language) {
            JyotiLanguage.ENGLISH ->
                "Hi $greetingName, I'm Jyoti, your RedHope blood coordination assistant. Ask me to find blood, draft an emergency request in plain words, discover nearby donation camps, or check donation eligibility."
            JyotiLanguage.HINDI ->
                "नमस्ते $greetingName, मैं ज्योति हूँ—आपकी RedHope रक्त सहायता सहायक। आप मुझसे रक्त खोजने, आपातकालीन अनुरोध तैयार करने, नज़दीकी रक्तदान शिविर खोजने या पात्रता की जानकारी ले सकते हैं।"
            JyotiLanguage.BENGALI ->
                "নমস্কার $greetingName, আমি জ্যোতি—আপনার RedHope রক্ত সহায়তা সহায়ক। রক্ত খোঁজা, জরুরি অনুরোধ তৈরি করা, কাছাকাছি রক্তদান শিবির দেখা বা রক্তদানের যোগ্যতা জানতে আমাকে জিজ্ঞাসা করুন।"
            JyotiLanguage.TAMIL ->
                "வணக்கம் $greetingName, நான் ஜோதி—உங்கள் RedHope இரத்த உதவித் துணை. இரத்தம் தேட, அவசர கோரிக்கை உருவாக்க, அருகிலுள்ள முகாம்களை அறிய அல்லது தகுதியை சரிபார்க்க என்னிடம் கேளுங்கள்."
            JyotiLanguage.TELUGU ->
                "నమస్కారం $greetingName, నేను జ్యోతి—మీ RedHope రక్త సహాయకురాలిని. రక్తం వెతకడానికి, అత్యవసర అభ్యర్థన రూపొందించడానికి, సమీప శిబిరాలు చూడటానికి లేదా అర్హత తెలుసుకోవడానికి నన్ను అడగండి."
            JyotiLanguage.MARATHI ->
                "नमस्कार $greetingName, मी ज्योती—तुमची RedHope रक्त सहाय्यक. रक्त शोधण्यासाठी, तातडीची विनंती तयार करण्यासाठी, जवळचे रक्तदान शिबिर पाहण्यासाठी किंवा पात्रता तपासण्यासाठी मला विचारा."
            JyotiLanguage.GUJARATI ->
                "નમસ્તે $greetingName, હું જ્યોતિ છું—તમારી RedHope રક્ત સહાયક. રક્ત શોધવા, તાત્કાલિક વિનંતી બનાવવા, નજીકના રક્તદાન શિબિરો જોવા અથવા પાત્રતા તપાસવા મને પૂછો."
            JyotiLanguage.KANNADA ->
                "ನಮಸ್ಕಾರ $greetingName, ನಾನು ಜ್ಯೋತಿ—ನಿಮ್ಮ RedHope ರಕ್ತ ಸಹಾಯಕಿ. ರಕ್ತ ಹುಡುಕಲು, ತುರ್ತು ವಿನಂತಿ ರಚಿಸಲು, ಸಮೀಪದ ಶಿಬಿರಗಳನ್ನು ನೋಡಲು ಅಥವಾ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಲು ನನ್ನನ್ನು ಕೇಳಿ."
            JyotiLanguage.MALAYALAM ->
                "നമസ്കാരം $greetingName, ഞാൻ ജ്യോതി—നിങ്ങളുടെ RedHope രക്ത സഹായി. രക്തം തിരയാനോ അടിയന്തര അഭ്യർത്ഥന സൃഷ്ടിക്കാനോ ക്യാമ്പുകൾ കണ്ടെത്താനോ യോഗ്യത അറിയാനോ എന്നോട് ചോദിക്കൂ."
            JyotiLanguage.ODIA ->
                "ନମସ୍କାର $greetingName, ମୁଁ ଜ୍ୟୋତି—ଆପଣଙ୍କ RedHope ରକ୍ତ ସହାୟିକା। ରକ୍ତ ଖୋଜିବା, ଜରୁରୀ ଅନୁରୋଧ ତିଆରି କରିବା, ନିକଟସ୍ଥ ଶିବିର ଦେଖିବା କିମ୍ବା ଯୋଗ୍ୟତା ଜାଣିବା ପାଇଁ ମତେ ପଚାରନ୍ତୁ।"
        }
    }

    fun quickPrompts(language: JyotiLanguage): List<String> = when (language) {
        JyotiLanguage.ENGLISH -> listOf(
            "Find O- blood in Bengaluru",
            "Urgent 2 units B+ needed at Apollo Bengaluru",
            "Donation camps near me",
            "Am I eligible to donate?",
            "Blood group compatibility"
        )
        JyotiLanguage.HINDI -> listOf(
            "Bengaluru में O- रक्त खोजें",
            "2 यूनिट B+ रक्त चाहिए Apollo Bengaluru",
            "नज़दीकी रक्तदान शिविर",
            "क्या मैं रक्तदान कर सकता हूँ?",
            "ब्लड ग्रुप संगतता"
        )
        JyotiLanguage.BENGALI -> listOf(
            "Kolkata-এ O- রক্ত খুঁজুন",
            "জরুরি 2 ইউনিট B+ রক্ত দরকার Apollo Kolkata",
            "কাছাকাছি রক্তদান শিবির",
            "আমি কি রক্তদান করতে পারি?",
            "রক্তের গ্রুপ সামঞ্জস্য"
        )
        JyotiLanguage.TAMIL -> listOf(
            "Chennai-ல் O- இரத்தம் தேடு",
            "அவசரம் 2 units B+ Apollo Chennai",
            "அருகிலுள்ள இரத்ததான முகாம்கள்",
            "நான் இரத்ததானம் செய்யலாமா?",
            "இரத்த வகை பொருத்தம்"
        )
        JyotiLanguage.TELUGU -> listOf(
            "Hyderabad లో O- రక్తం వెతకండి",
            "అత్యవసరం 2 units B+ Apollo Hyderabad",
            "సమీప రక్తదాన శిబిరాలు",
            "నేను రక్తదానం చేయవచ్చా?",
            "బ్లడ్ గ్రూప్ అనుకూలత"
        )
        JyotiLanguage.MARATHI -> listOf(
            "Pune मध्ये O- रक्त शोधा",
            "तातडीचे 2 units B+ Ruby Hall Pune",
            "जवळचे रक्तदान शिबिर",
            "मी रक्तदान करू शकतो का?",
            "रक्तगट सुसंगतता"
        )
        JyotiLanguage.GUJARATI -> listOf(
            "Ahmedabad માં O- રક્ત શોધો",
            "તાત્કાલિક 2 units B+ Civil Hospital Ahmedabad",
            "નજીકના રક્તદાન શિબિર",
            "શું હું રક્તદાન કરી શકું?",
            "રક્ત જૂથ સુસંગતતા"
        )
        JyotiLanguage.KANNADA -> listOf(
            "Bengaluru ನಲ್ಲಿ O- ರಕ್ತ ಹುಡುಕಿ",
            "ತುರ್ತು 2 units B+ Apollo Bengaluru",
            "ಸಮೀಪದ ರಕ್ತದಾನ ಶಿಬಿರಗಳು",
            "ನಾನು ರಕ್ತದಾನ ಮಾಡಬಹುದೇ?",
            "ರಕ್ತದ ಗುಂಪು ಹೊಂದಾಣಿಕೆ"
        )
        JyotiLanguage.MALAYALAM -> listOf(
            "Kochi-ൽ O- രക്തം തിരയുക",
            "അടിയന്തരം 2 units B+ Medical College Kochi",
            "സമീപത്തെ രക്തദാന ക്യാമ്പുകൾ",
            "എനിക്ക് രക്തദാനം ചെയ്യാമോ?",
            "രക്തഗ്രൂപ്പ് പൊരുത്തം"
        )
        JyotiLanguage.ODIA -> listOf(
            "Bhubaneswar ରେ O- ରକ୍ତ ଖୋଜନ୍ତୁ",
            "ଜରୁରୀ 2 units B+ AIIMS Bhubaneswar",
            "ନିକଟସ୍ଥ ରକ୍ତଦାନ ଶିବିର",
            "ମୁଁ ରକ୍ତଦାନ କରିପାରିବି କି?",
            "ରକ୍ତ ଗ୍ରୁପ୍ ମେଳ"
        )
    }

    fun disclaimer(language: JyotiLanguage): String = when (language) {
        JyotiLanguage.ENGLISH ->
            "Jyoti provides general informational assistance and does not replace medical professionals or authorized blood bank decisions."
        JyotiLanguage.HINDI ->
            "ज्योति केवल सामान्य जानकारी देती है; यह चिकित्सकों या अधिकृत ब्लड बैंक के निर्णय का स्थान नहीं लेती।"
        JyotiLanguage.BENGALI ->
            "জ্যোতি শুধুমাত্র সাধারণ তথ্য সহায়তা দেয়; এটি চিকিৎসক বা অনুমোদিত ব্লাড ব্যাংকের সিদ্ধান্তের বিকল্প নয়।"
        JyotiLanguage.TAMIL ->
            "ஜோதி பொதுவான தகவல் உதவியை மட்டுமே வழங்குகிறது; இது மருத்துவர்கள் அல்லது அங்கீகரிக்கப்பட்ட இரத்த வங்கிகளின் முடிவுக்கு மாற்றல்ல."
        JyotiLanguage.TELUGU ->
            "జ్యోతి సాధారణ సమాచార సహాయం మాత్రమే అందిస్తుంది; ఇది వైద్యులు లేదా అధికారిక బ్లడ్ బ్యాంక్ నిర్ణయాలకు ప్రత్యామ్నాయం కాదు."
        JyotiLanguage.MARATHI ->
            "ज्योती केवळ सामान्य माहिती देते; ती डॉक्टर किंवा अधिकृत रक्तपेढीच्या निर्णयाला पर्याय नाही."
        JyotiLanguage.GUJARATI ->
            "જ્યોતિ માત્ર સામાન્ય માહિતી આપે છે; તે ડૉક્ટર અથવા અધિકૃત બ્લડ બેંકના નિર્ણયનો વિકલ્પ નથી."
        JyotiLanguage.KANNADA ->
            "ಜ್ಯೋತಿ ಸಾಮಾನ್ಯ ಮಾಹಿತಿ ಸಹಾಯವನ್ನು ಮಾತ್ರ ನೀಡುತ್ತದೆ; ಇದು ವೈದ್ಯರು ಅಥವಾ ಅಧಿಕೃತ ರಕ್ತನಿಧಿಯ ನಿರ್ಧಾರಕ್ಕೆ ಪರ್ಯಾಯವಲ್ಲ."
        JyotiLanguage.MALAYALAM ->
            "ജ്യോതി പൊതുവായ വിവര സഹായം മാത്രമാണ് നൽകുന്നത്; ഇത് ഡോക്ടർമാരുടെയോ അംഗീകൃത ബ്ലഡ് ബാങ്കുകളുടെയോ തീരുമാനത്തിന് പകരമല്ല."
        JyotiLanguage.ODIA ->
            "ଜ୍ୟೋତି କେବଳ ସାଧାରଣ ସୂଚନା ସହାୟତା ଦିଏ; ଏହା ଡାକ୍ତର କିମ୍ବା ସ୍ୱୀକୃତ ରକ୍ତଭଣ୍ଡାରର ନିଷ୍ପତ୍ତିର ବିକଳ୍ପ ନୁହେଁ।"
    }

    fun eligibilityGuidance(language: JyotiLanguage, daysUntilEligible: Int): String {
        val personalStatus = if (daysUntilEligible > 0) {
            when (language) {
                JyotiLanguage.ENGLISH -> "Based on your profile, you have $daysUntilEligible days remaining in your 90-day recovery cooldown."
                JyotiLanguage.HINDI -> "आपकी प्रोफ़ाइल के अनुसार, आपके 90-दिन के अंतराल में अभी $daysUntilEligible दिन बाकी हैं।"
                JyotiLanguage.BENGALI -> "আপনার প্রোফাইল অনুযায়ী, ৯০ দিনের বিরতিতে এখনও $daysUntilEligible দিন বাকি আছে।"
                JyotiLanguage.TAMIL -> "உங்கள் சுயவிவரப்படி, 90 நாள் இடைவெளியில் இன்னும் $daysUntilEligible நாட்கள் உள்ளன."
                JyotiLanguage.TELUGU -> "మీ ప్రొఫైల్ ప్రకారం, 90 రోజుల విరామంలో ఇంకా $daysUntilEligible రోజులు ఉన్నాయి."
                JyotiLanguage.MARATHI -> "तुमच्या प्रोफाइलनुसार, ९० दिवसांच्या कालावधीत अजून $daysUntilEligible दिवस बाकी आहेत."
                else -> "Based on your profile, $daysUntilEligible days remain in your 90-day recovery cooldown."
            }
        } else {
            when (language) {
                JyotiLanguage.ENGLISH -> "Your profile shows no active cooldown—you appear eligible if you meet standard health checks."
                JyotiLanguage.HINDI -> "आपकी प्रोफ़ाइल में कोई सक्रिय प्रतीक्षा अवधि नहीं है—स्वास्थ्य जांच पूरी होने पर आप रक्तदान कर सकते हैं।"
                JyotiLanguage.BENGALI -> "আপনার প্রোফাইলে কোনো সক্রিয় বিরতি নেই—স্বাস্থ্য পরীক্ষা ঠিক থাকলে আপনি রক্তদান করতে পারবেন।"
                JyotiLanguage.TAMIL -> "உங்கள் சுயவிவரத்தில் காத்திருப்பு காலம் இல்லை—சுகாதார பரிசோதனையில் தேர்ச்சி பெற்றால் தானம் செய்யலாம்."
                JyotiLanguage.TELUGU -> "మీ ప్రొఫైల్‌లో కూల్‌డౌన్ లేదు—ఆరోగ్య పరీక్షలో అర్హులైతే మీరు రక్తదానం చేయవచ్చు."
                JyotiLanguage.MARATHI -> "तुमच्या प्रोफाइलवर कोणताही प्रतीक्षा कालावधी नाही—आरोग्य तपासणी पूर्ण केल्यास तुम्ही रक्तदान करू शकता."
                else -> "No active cooldown on your profile—you appear eligible subject to standard health screening."
            }
        }

        val coreRules = when (language) {
            JyotiLanguage.ENGLISH ->
                "Standard blood donation guidelines:\n• Age: 18–65 years\n• Weight: at least 50 kg\n• Interval: at least 90 days between whole-blood donations\n• Health: normal temperature, pulse, blood pressure, and adequate hemoglobin (typically ≥12.5 g/dL)\n• Before donating: eat a light meal and drink plenty of water."
            JyotiLanguage.HINDI ->
                "सामान्य रक्तदान दिशानिर्देश:\n• आयु: 18–65 वर्ष\n• वजन: कम से कम 50 किग्रा\n• अंतराल: दो रक्तदान के बीच कम से कम 90 दिन\n• स्वास्थ्य: सामान्य तापमान, रक्तचाप और पर्याप्त हीमोग्लोबिन (≥12.5 g/dL)\n• रक्तदान से पहले हल्का भोजन और पर्याप्त पानी लें।"
            JyotiLanguage.BENGALI ->
                "সাধারণ রক্তদান নির্দেশিকা:\n• বয়স: ১৮–৬৫ বছর\n• ওজন: কমপক্ষে ৫০ কেজি\n• বিরতি: দুটি রক্তদানের মধ্যে কমপক্ষে ৯০ দিন\n• স্বাস্থ্য: স্বাভাবিক তাপমাত্রা, রক্তচাপ এবং পর্যাপ্ত হিমোগ্লোবিন (≥12.5 g/dL)\n• রক্তদানের আগে হালকা খাবার ও পর্যাপ্ত জল পান করুন।"
            JyotiLanguage.TAMIL ->
                "பொது இரத்ததான வழிகாட்டுதல்:\n• வயது: 18–65\n• எடை: குறைந்தது 50 கிலோ\n• இடைவெளி: 90 நாட்கள்\n• ஆரோக்கியம்: இயல்பான இரத்த அழுத்தம் மற்றும் ஹீமோகுளோபின் (≥12.5 g/dL)\n• தானத்திற்கு முன் லேசான உணவு மற்றும் தண்ணீர் அருந்தவும்."
            JyotiLanguage.TELUGU ->
                "సాధారణ రక్తదాన నియమాలు:\n• వయస్సు: 18–65 సంవత్సరాలు\n• బరువు: కనీసం 50 కిలోలు\n• విరామం: కనీసం 90 రోజులు\n• ఆరోగ్యం: సాధారణ రక్తపోటు మరియు హిమోగ్లోబిన్ (≥12.5 g/dL)\n• దానం ముందు తేలికపాటి ఆహారం మరియు నీరు తీసుకోండి."
            JyotiLanguage.MARATHI ->
                "सामान्य रक्तदान मार्गदर्शक तत्त्वे:\n• वय: १८–६५ वर्षे\n• वजन: किमान ५० किलो\n• अंतर: दोन रक्तदानांमध्ये किमान ९० दिवस\n• आरोग्य: सामान्य रक्तदाब आणि हिमोग्लोबिन (≥12.5 g/dL)\n• रक्तदानापूर्वी हलका आहार घ्या आणि भरपूर पाणी प्या."
            else ->
                "Standard blood donation guidelines:\n• Age: 18–65 years\n• Weight: ≥50 kg\n• Interval: ≥90 days between donations\n• Health: normal BP & hemoglobin ≥12.5 g/dL"
        }
        return "$personalStatus\n\n$coreRules"
    }

    fun donationFaq(language: JyotiLanguage): String = when (language) {
        JyotiLanguage.ENGLISH ->
            "How blood donation works on RedHope:\n1. Registration & Mini Checkup: A clinician checks pulse, blood pressure, and hemoglobin (5–10 mins).\n2. Donation: Drawing 1 unit (~350–450 ml) takes about 10–15 minutes using sterile, single-use equipment.\n3. Rest & Refreshments: Rest for 10–15 minutes with fluids before leaving.\n4. Log in Donor Hub: Record your donation to track milestones and your 90-day eligibility timer."
        JyotiLanguage.HINDI ->
            "रक्तदान प्रक्रिया:\n1. पंजीकरण और जांच: नाड़ी, रक्तचाप और हीमोग्लोबिन की जांच (5–10 मिनट)।\n2. रक्तदान: स्टेराइल सिंगल-यूज़ किट से 1 यूनिट (~350–450 ml) में लगभग 10–15 मिनट लगते हैं।\n3. विश्राम: 10–15 मिनट आराम करें और पेय पदार्थ लें।\n4. Donor Hub में दर्ज करें ताकि 90-दिन का टाइमर अपडेट हो।"
        JyotiLanguage.BENGALI ->
            "রক্তদান প্রক্রিয়া:\n১. নিবন্ধন ও স্বাস্থ্য পরীক্ষা: নাড়ি, রক্তচাপ ও হিমোগ্লোবিন পরীক্ষা (৫–১০ মিনিট)।\n২. রক্তদান: জীবাণুমুক্ত সিঙ্গেল-ইউজ সরঞ্জামে ১ ইউনিট (~৩৫০–৪৫০ মিলি) নিতে ১০–১৫ মিনিট লাগে।\n৩. বিশ্রাম: ১০–১৫ মিনিট বিশ্রাম ও পানীয় গ্রহণ করুন।\n৪. Donor Hub-এ আপনার রক্তদান নথিভুক্ত করুন।"
        JyotiLanguage.TAMIL ->
            "இரத்ததான செயல்முறை:\n1. பதிவு & சுகாதார பரிசோதனை (5–10 நிமிடங்கள்).\n2. தானம்: சுத்தமான ஒருமுறை பயன்படுத்தும் கருவிகள் மூலம் 10–15 நிமிடங்கள்.\n3. ஓய்வு & பானம்: 10–15 நிமிடங்கள் ஓய்வு எடுக்கவும்.\n4. Donor Hub-ல் பதிவு செய்யவும்."
        JyotiLanguage.TELUGU ->
            "రక్తదాన ప్రక్రియ:\n1. నమోదు & ఆరోగ్య పరీక్ష (5–10 నిమిషాలు).\n2. రక్తదానం: స్టెరైల్ సింగిల్-యూజ్ కిట్‌తో 10–15 నిమిషాలు.\n3. విశ్రాంతి & పానీయాలు: 10–15 నిమిషాలు విశ్రాంతి తీసుకోండి.\n4. Donor Hub లో నమోదు చేయండి."
        JyotiLanguage.MARATHI ->
            "रक्तदान प्रक्रिया:\n१. नोंदणी आणि तपासणी: नाडी, रक्तदाब आणि हिमोग्लोबिन तपासणी (५–१० मिनिटे).\n२. रक्तदान: निर्जंतुक सिंगल-यूज किटद्वारे १०–१५ मिनिटे.\n३. विश्रांती: १०–१५ मिनिटे विश्रांती घ्या.\n४. Donor Hub मध्ये नोंद करा."
        else ->
            "How blood donation works on RedHope:\n1. Registration & Mini Checkup (5–10 mins)\n2. Donation (~10–15 mins with sterile single-use kit)\n3. Rest & fluids (10–15 mins)\n4. Log in Donor Hub to track milestones & 90-day eligibility."
    }

    fun bloodCompatibilityGuide(language: JyotiLanguage): String = when (language) {
        JyotiLanguage.ENGLISH ->
            "Red Blood Cell Compatibility Quick Guide:\n• Universal Donor: O- (can donate to all groups in emergencies)\n• Universal Recipient: AB+ (can receive red cells from all groups)\n• O+ can donate to: O+, A+, B+, AB+\n• A+ can donate to: A+, AB+\n• B+ can donate to: B+, AB+\n• Rh-negative recipients should receive Rh-negative blood whenever available."
        JyotiLanguage.HINDI ->
            "रक्त समूह संगतता मार्गदर्शिका:\n• सर्वदाता (Universal Donor): O-\n• सर्वग्राही (Universal Recipient): AB+\n• O+ दे सकते हैं: O+, A+, B+, AB+\n• A+ दे सकते हैं: A+, AB+\n• B+ दे सकते हैं: B+, AB+\n• हमेशा ब्लड बैंक द्वारा क्रॉस-मैच जांच के बाद ही रक्त चढ़ाया जाता है।"
        JyotiLanguage.BENGALI ->
            "রক্তের গ্রুপ সামঞ্জস্য নির্দেশিকা:\n• সার্বজনীন দাতা (Universal Donor): O-\n• সার্বজনীন গ্রহীতা (Universal Recipient): AB+\n• O+ দিতে পারে: O+, A+, B+, AB+\n• A+ দিতে পারে: A+, AB+\n• B+ দিতে পারে: B+, AB+\n• চূড়ান্ত ব্যবহারের আগে ব্লাড ব্যাংকের ক্রস-ম্যাচিং জরুরি।"
        else ->
            "Red Blood Cell Compatibility:\n• Universal Donor: O-\n• Universal Recipient: AB+\n• O+ -> O+, A+, B+, AB+\n• A+ -> A+, AB+\n• B+ -> B+, AB+\nAlways confirm cross-matching with the blood bank."
    }

    fun navigationHelp(language: JyotiLanguage): String = when (language) {
        JyotiLanguage.ENGLISH ->
            "Here is how to get around RedHope:\n• Search tab: Find verified blood banks and filter by blood group or city (supports natural language).\n• Requests tab: Create emergency blood requests, track fulfilment, and respond to nearby requests.\n• Community tab: Discover and register for donation camps and community campaigns.\n• Alerts tab: View donor requests, camp reminders, and notification preferences.\n• Profile & Donor Hub: Manage your blood group, availability toggle, and donation history."
        JyotiLanguage.HINDI ->
            "RedHope में नेविगेशन:\n• Search: ब्लड बैंक और रक्त उपलब्धता खोजें।\n• Requests: आपातकालीन अनुरोध बनाएं और स्थिति देखें।\n• Community: रक्तदान शिविर और अभियानों से जुड़ें।\n• Alerts: सूचनाएं और प्राथमिकताएं देखें।\n• Profile & Donor Hub: अपनी उपलब्धता और रक्तदान इतिहास प्रबंधित करें।"
        else ->
            "RedHope Navigation:\n• Search: Find verified blood banks & availability.\n• Requests: Create or respond to emergency blood requests.\n• Community: Join donation camps & campaigns.\n• Alerts: Check notifications & preferences.\n• Profile & Donor Hub: Manage donor availability & history."
    }
}
