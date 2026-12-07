"""About, Privacy, Terms and Install pages.

Kept in code rather than JSON because they are prose with a few settings
mixed in (contact email, Play link). Everything here describes what the app
actually does - update it whenever data handling changes.
"""

from __future__ import annotations

import html
import json
from functools import lru_cache
from pathlib import Path
from typing import Optional

from app.config import get_settings

UPDATED = "2026-11-27"


def _e(s: str) -> str:
    return html.escape(s, quote=True)


def _contact(lang: str) -> str:
    mail = get_settings().contact_email
    if not mail:
        return ""
    m = _e(mail)
    if lang == "ml":
        return f'<h2>ബന്ധപ്പെടുക</h2><p>ചോദ്യങ്ങൾക്കും തിരുത്തലുകൾക്കും: <a href="mailto:{m}">{m}</a></p>'
    return f'<h2>Contact</h2><p>Questions and corrections: <a href="mailto:{m}">{m}</a></p>'


def _about(lang: str) -> tuple[str, str, str]:
    if lang == "ml":
        t = "iDrive-നെക്കുറിച്ച്"
        d = "iDrive ഇന്ത്യയ്ക്കും കേരളത്തിനുമുള്ള സൗജന്യ, സ്വതന്ത്ര ഡ്രൈവിങ് തിയറി പഠന ഉപകരണമാണ്. ഇത് ഒരു സർക്കാർ സേവനമല്ല."
        b = f"""<h1>{t}</h1><p class="answer">{d}</p>
<h2>നിങ്ങൾക്ക് എന്തൊക്കെ പഠിക്കാം</h2>
<p>തുടക്കക്കാരുടെ അടിസ്ഥാന അറിവുകളിൽ നിന്ന് കൂടുതൽ ഉയർന്ന ഡ്രൈവിങ് അറിവുകളിലേക്ക് ക്രമീകരിച്ച 12 പഠന മൊഡ്യൂളുകളാണ് iDrive-ൽ ഉള്ളത്. ഡ്രൈവിങ് ഉത്തരവാദിത്തം, റോഡ് ബോധം, വാഹന നിയന്ത്രണങ്ങളും സംവിധാനങ്ങളും, ഡാഷ്ബോർഡ് മുന്നറിയിപ്പ് ലൈറ്റുകൾ, റോഡ് ചിഹ്നങ്ങൾ, ഗതാഗത നിയമങ്ങൾ, പ്രായോഗിക ഡ്രൈവിങ് രീതികൾ, പ്രതിരോധാത്മക ഡ്രൈവിങ്, വാഹന പരിപാലനം, അടിയന്തര സാഹചര്യങ്ങൾ, വാഹന ചലനശാസ്ത്രം, മനുഷ്യ ഘടകങ്ങൾ, ലൈസൻസിങ് എന്നിവ ഇതിൽ ഉൾപ്പെടുന്നു.</p>
<ul>
<li><strong>റോഡ് ചിഹ്നങ്ങളും സിഗ്നലുകളും:</strong> നിയന്ത്രണ, മുന്നറിയിപ്പ്, വിവര വിഭാഗങ്ങളിലായി 255 ചിഹ്നങ്ങൾ പഠിക്കാം. ഓരോ ചിഹ്നവും തുറന്ന് അതിന്റെ അർത്ഥം, ഡ്രൈവർ സ്വീകരിക്കേണ്ട നടപടി, അത് കാണപ്പെടുന്ന റോഡ് സാഹചര്യം എന്നിവ മനസ്സിലാക്കാം.</li>
<li><strong>നിയമങ്ങളും റോഡ് കഴിവുകളും:</strong> ലെയ്ൻ പാലിക്കൽ, മുൻഗണനാവകാശം, വേഗം, സുരക്ഷിത അകലം, മറികടക്കൽ, ജംഗ്ഷനുകൾ, റോഡിലെ കൂടുതൽ ശ്രദ്ധ ആവശ്യമായ യാത്രക്കാർ തുടങ്ങിയ 18 വിഷയങ്ങളും അനുബന്ധ ലേഖനങ്ങളും പഠിക്കാം.</li>
<li><strong>വാഹന അറിവ്:</strong> ഡാഷ്ബോർഡ് മുന്നറിയിപ്പ് ലൈറ്റുകൾ, വാഹന ഭാഗങ്ങൾ, അടിസ്ഥാന പരിപാലന പരിശോധനകൾ, വാഹനം നീങ്ങാനും നിർത്താനും സഹായിക്കുന്ന സംവിധാനങ്ങൾ എന്നിവ മനസ്സിലാക്കാം.</li>
<li><strong>അപകട തിരിച്ചറിവ്:</strong> കാൽനടയാത്രക്കാർ, ഇരുചക്രവാഹനങ്ങൾ, ജംഗ്ഷനുകൾ, ഹൈവേകൾ, വലിയ വാഹനങ്ങൾ, ഗ്രാമീണ റോഡുകൾ, കാലാവസ്ഥ, നഗര ഗതാഗതം എന്നിവ ഉൾപ്പെടുന്ന 52 സംവേദനാത്മക റോഡ് സാഹചര്യങ്ങൾ പരിശീലിക്കാം. അപകടസാധ്യത വളരുന്നത് നേരത്തേ തിരിച്ചറിഞ്ഞ് പ്രതികരണം തിരഞ്ഞെടുക്കാൻ അഭ്യസിക്കാം.</li>
<li><strong>ഡ്രൈവിങ് ശാസ്ത്രം:</strong> പ്രതികരണ സമയം, നിർത്തൽ ദൂരം, ബ്രേക്കിങ്, റോഡ് ഗ്രിപ്പ്, വളവുകളിലെ ചലനം, കാഴ്ചപരിധി, സുരക്ഷിത ഡ്രൈവിങ്ങിന് പിന്നിലെ മറ്റു ശാസ്ത്രീയ ആശയങ്ങൾ എന്നിവ പരീക്ഷണങ്ങളിലൂടെ മനസ്സിലാക്കാം.</li>
</ul>
<h2>പരിശീലിച്ച് അറിവ് പരിശോധിക്കുക</h2>
<p>ചിഹ്നങ്ങൾ തിരിച്ചറിയൽ, വിഷയാധിഷ്ഠിത പരിശീലനം, ഫ്ലാഷ് കാർഡുകൾ, തെറ്റിയ ചോദ്യങ്ങൾ വീണ്ടും കൊണ്ടുവരുന്ന ആവർത്തന പഠനം എന്നിവ ഉപയോഗിക്കാം. ചോദ്യശേഖരത്തിൽ 471 മൾട്ടിപ്പിൾ ചോയ്സ് ചോദ്യങ്ങളുണ്ട്. സമയപരിധിയുള്ള മോക്ക് പരീക്ഷയിൽ ചിഹ്നങ്ങളും തിയറിയും ഉൾപ്പെടുത്തി 30 ചോദ്യങ്ങൾ വരും; ഉത്തരങ്ങൾ സെർവറിലാണ് വിലയിരുത്തുന്നത്. മോക്ക് പരീക്ഷാ ഫലം പഠനസഹായം മാത്രമാണ്; ഔദ്യോഗിക പരീക്ഷാഫലം ഉറപ്പാക്കുന്നതല്ല.</p>
<p>പരിശീലന ഉപകരണങ്ങൾ, മോക്ക് പരീക്ഷകൾ, ഉപകരണങ്ങൾക്കിടയിലെ പുരോഗതി സമന്വയം എന്നിവയ്ക്ക് അക്കൗണ്ട് ആവശ്യമാണ്. പൊതുവായ ചിഹ്ന ലൈബ്രറിയും തിയറി വായനയും സൈൻ ഇൻ ചെയ്യാതെ ഉപയോഗിക്കാം.</p>
<h2>ചെയ്ത് പഠിക്കുക</h2>
<p>ചില വിഷയങ്ങൾക്ക് സംവേദനാത്മക ദൃശ്യാവിഷ്കാരങ്ങളും ഡ്രൈവിങ് ഗെയിമുകളും ഉണ്ട്. പ്രതികരണ സമയം, ബ്രേക്കിങ് ദൂരം, സുരക്ഷിത അകലം, ശ്രദ്ധ, റോഡിലെ തീരുമാനങ്ങൾ തുടങ്ങിയ ആശയങ്ങൾ പരീക്ഷിച്ച് ഫലം പരിശോധിക്കാം. ഇവ പഠനത്തിനുള്ള സിമുലേഷനുകളാണ്; യഥാർത്ഥ ഗതാഗതത്തിലെ എല്ലാ സാഹചര്യങ്ങളും ഫലങ്ങളും പുനരാവിഷ്കരിക്കാനാവില്ല.</p>
<h2>നിങ്ങളുടെ പഠന പുരോഗതി</h2>
<p>അക്കൗണ്ട് ഉപയോഗിക്കുമ്പോൾ പൂർത്തിയാക്കിയ പാഠങ്ങൾ, പരിശീലന പ്രകടനം, ആവർത്തന പഠനത്തിനുള്ള ഇനങ്ങൾ, ബുക്ക്മാർക്കുകൾ, പഠന നേട്ടങ്ങൾ എന്നിവ ഒരുമിച്ച് സൂക്ഷിക്കാം. പഠന പ്രവർത്തനത്തെ അടിസ്ഥാനമാക്കി ഡാഷ്ബോർഡ് പുരോഗതി, തയ്യാറെടുപ്പ്, കൂടുതൽ പരിശീലനം ആവശ്യമുള്ള മേഖലകൾ എന്നിവ കാണിക്കുന്നു. സൈൻ ഇൻ ചെയ്താൽ ഉപകരണങ്ങൾക്കിടയിൽ പുരോഗതി സമന്വയിപ്പിക്കാനും കഴിയും.</p>
<h2>ഭാഷകളും ഉപയോഗ സൗകര്യവും</h2>
<p>ഇംഗ്ലീഷ്, മലയാളം, തമിഴ്, ഹിന്ദി, കന്നഡ, തെലുങ്ക് എന്നീ ആറ് ഭാഷകളിൽ iDrive പഠന ഉള്ളടക്കവും ഇന്റർഫേസ് പിന്തുണയും നൽകുന്നു. ഭാഷാ തിരഞ്ഞെടുപ്പിൽ നിന്ന് ഭാഷ തിരഞ്ഞെടുക്കാം. ഫോണുകളിലും വലിയ സ്ക്രീനുകളിലും ഉപയോഗിക്കാൻ രൂപകൽപ്പന ചെയ്തതും ഇൻസ്റ്റാൾ ചെയ്യാവുന്ന വെബ് ആപ്പ് അനുഭവമുള്ളതുമാണ്.</p>
<h2>ഓൺലൈനിലും ഓഫ്‌ലൈനിലും</h2>
<p>iDrive ഒരു Progressive Web App (PWA) ആണ്. അനുയോജ്യമായ ഫോണിലോ കമ്പ്യൂട്ടറിലോ ബ്രൗസറിൽ നിന്ന് ആപ്പായി ചേർക്കാം. ആപ്പ് തുറന്ന് പഠന പാക്ക് സംരക്ഷിച്ച ശേഷം ചിഹ്നങ്ങൾ, പാഠങ്ങൾ, തിയറി ഉള്ളടക്കം തുടങ്ങിയ പിന്തുണയുള്ള വായനാ ഭാഗങ്ങൾ ഓഫ്‌ലൈനിലും ലഭ്യമായേക്കാം. മോക്ക് പരീക്ഷകൾ, പരിശീലന ഉപകരണങ്ങൾ, പുരോഗതി സമന്വയം, AI ഉത്തരങ്ങൾ തുടങ്ങിയ അക്കൗണ്ട്/നെറ്റ്‌വർക്ക് ആശ്രിത സൗകര്യങ്ങൾക്ക് ഇന്റർനെറ്റ് ആവശ്യമാണ്.</p>
<h2>AI ഇൻസ്ട്രക്ടർ</h2>
<p>സൈൻ ഇൻ ചെയ്ത ഉപയോക്താക്കൾക്ക് ബന്ധപ്പെട്ട iDrive പാഠങ്ങളും റഫറൻസുകളും ഉപയോഗിച്ച് ഒരു വിഷയം വിശദീകരിക്കാൻ AI ഇൻസ്ട്രക്ടറോട് ചോദിക്കാം. ഉത്തരങ്ങളിൽ ഉറവിടങ്ങൾ കാണിച്ചേക്കാം; എങ്കിലും AI ഉത്തരം അപൂർണ്ണമോ തെറ്റോ ആകാം. AI സേവനം ലഭ്യമല്ലെങ്കിൽ ബന്ധപ്പെട്ട iDrive ഉള്ളടക്കം കണ്ടെത്താൻ തിരച്ചിൽ സഹായിക്കും. അടിയന്തര റോഡ് തീരുമാനങ്ങൾക്കോ ഔദ്യോഗിക ഉറവിടത്തിന് പകരമായോ AI ഉത്തരങ്ങളെ ആശ്രയിക്കരുത്.</p>
<h2>കൃത്യത, ഉറവിടങ്ങൾ, പരിമിതികൾ</h2>
<p>നിയമപരമോ ചട്ടപരമോ ആയ പ്രസ്താവനകൾ വരുന്നിടത്ത് പിന്തുണയ്ക്കുന്ന റഫറൻസും പരിശോധിച്ച തീയതിയും കാണിക്കാനാണ് iDrive ശ്രമിക്കുന്നത്. നിയമങ്ങളും വിജ്ഞാപനങ്ങളും റോഡിന്റെ സാഹചര്യങ്ങളും പ്രാദേശിക നിർദ്ദേശങ്ങളും മാറാം. മാറാൻ സാധ്യതയുള്ളതിനാൽ പിഴത്തുകകൾ പ്രസിദ്ധീകരിക്കുന്നില്ല. ഉദാഹരണ റോഡ് കഥകളും സിമുലേഷനുകളും പഠനത്തിനുള്ളവയാണ്; യഥാർത്ഥ സംഭവങ്ങളുടെ റിപ്പോർട്ടുകളോ യഥാർത്ഥ ഫലങ്ങളുടെ ഉറപ്പോ അല്ല.</p>
<p>റോഡിൽ നിലവിലുള്ള ചിഹ്നങ്ങൾ, സിഗ്നലുകൾ, അധികാരപ്പെട്ട ഉദ്യോഗസ്ഥരുടെ നിർദ്ദേശങ്ങൾ, യഥാർത്ഥ സാഹചര്യങ്ങൾ എന്നിവയാണ് എല്ലായ്പ്പോഴും പാലിക്കേണ്ടത്. നിലവിലെ ലൈസൻസിങ് ആവശ്യകതകളും നിയമത്തിന്റെ ഔദ്യോഗിക പാഠവും ബന്ധപ്പെട്ട സർക്കാർ ഉറവിടങ്ങളിൽ, നിങ്ങളുടെ പ്രാദേശിക RTO-യിലും Parivahan-ലും പരിശോധിക്കുക. യഥാർത്ഥ ഡ്രൈവിങ് കഴിവുകൾ നേടാൻ യോഗ്യനായ പരിശീലകനെയും നിയമാനുസൃതമായ മേൽനോട്ടത്തിലുള്ള പരിശീലനത്തെയും ആശ്രയിക്കുക.</p>
<h2>സ്വതന്ത്ര പദ്ധതി; സർക്കാർ സേവനമല്ല</h2>
<p>iDrive ഒരു സ്വതന്ത്ര വിദ്യാഭ്യാസ പദ്ധതിയാണ്. ഇത് ഇന്ത്യാ സർക്കാർ, കേരള സർക്കാർ, ഏതെങ്കിലും റീജിയണൽ ട്രാൻസ്‌പോർട്ട് ഓഫീസ് (RTO), മോട്ടോർ വാഹന വകുപ്പ്, Parivahan എന്നിവ നടത്തുന്നതോ അംഗീകരിക്കുന്നതോ പിന്തുണയ്ക്കുന്നതോ പരിപാലിക്കുന്നതോ അല്ല. ലൈസൻസ് അപേക്ഷകൾ സ്വീകരിക്കുകയോ ലൈസൻസ് നൽകുകയോ ഔദ്യോഗിക ലേണേഴ്സ്/ഡ്രൈവിങ് പരീക്ഷകൾ നടത്തുകയോ ചെയ്യുന്നില്ല.</p>
<h2>അഭിപ്രായങ്ങളും തിരുത്തലുകളും</h2>
<p>പഠന ഉള്ളടക്കം വ്യക്തവും കൃത്യവുമായിരിക്കണം. വിശദീകരണം വ്യക്തമല്ലാത്തതോ, വിവർത്തന പ്രശ്നമോ, പ്രവർത്തിക്കാത്ത സൗകര്യമോ, വസ്തുതാപരമായ പിശകോ കണ്ടാൽ അറിയിക്കുക; അത് പരിശോധിച്ച് മെച്ചപ്പെടുത്താൻ സഹായിക്കും.</p>
{_contact(lang)}"""
        return t, d, b
    t = "About iDrive"
    d = "Explore iDrive’s multilingual driving-theory curriculum, road-sign library, practice tests, hazard scenarios, interactive science labs, offline learning and safety-first approach for India and Kerala."
    return t, d, _translations()["pages"]["about"]["en"]["body"].replace("{{CONTACT_BLOCK}}", _contact("en"))


def _privacy(lang: str) -> tuple[str, str, str]:
    s = get_settings()
    ga = bool(s.ga_measurement_id or s.ads_id)
    if lang == "ml":
        t = "സ്വകാര്യതാ നയം"
        d = "iDrive നിങ്ങളെക്കുറിച്ച് എന്ത് വിവരങ്ങൾ സൂക്ഷിക്കുന്നു, എന്തിന്, മറ്റാരൊക്കെ കാണുന്നു, അക്കൗണ്ടും വിവരങ്ങളും എങ്ങനെ ഇല്ലാതാക്കാം."
        an = ("<h2>അനലിറ്റിക്സ്</h2><p>സൈറ്റ് എങ്ങനെ ഉപയോഗിക്കപ്പെടുന്നു എന്ന് മനസ്സിലാക്കാനും പരസ്യങ്ങളുടെ ഫലം അളക്കാനും ഞങ്ങൾ Google Analytics / Google Ads ഉപയോഗിക്കുന്നു. ഇവ Google-ന്റെ കുക്കികൾ വെക്കുകയും സന്ദർശിച്ച പേജുകൾ, ഉപകരണ തരം, ഏകദേശ സ്ഥലം തുടങ്ങിയവ Google-ലേക്ക് അയക്കുകയും ചെയ്യുന്നു. ഒരു പരസ്യത്തിലൂടെയാണ് വന്നതെങ്കിൽ ആ ക്ലിക്ക് ഐഡി നിങ്ങളുടെ ബ്രൗസറിലും (അക്കൗണ്ട് ഉണ്ടാക്കിയാൽ) അക്കൗണ്ടിനൊപ്പവും സൂക്ഷിക്കുന്നു.</p>"
              if ga else "<h2>അനലിറ്റിക്സ്</h2><p>iDrive നിലവിൽ അനലിറ്റിക്സോ പരസ്യ ട്രാക്കിങ്ങോ ഉപയോഗിക്കുന്നില്ല. ഇത് മാറിയാൽ ഈ പേജ് ആദ്യം പുതുക്കും.</p>")
        b = f"""<h1>{t}</h1><p class="answer">{d} അവസാനം പുതുക്കിയത്: {UPDATED}.</p>
<h2>അക്കൗണ്ട് ഇല്ലാതെ</h2><p>സൈൻ ഇൻ ചെയ്യാതെ ഉപയോഗിക്കുമ്പോൾ നിങ്ങളുടെ പുരോഗതി, ഭാഷ, തീം എന്നിവ നിങ്ങളുടെ ബ്രൗസറിൽ (local storage) മാത്രം സൂക്ഷിക്കുന്നു. ഓഫ്‌ലൈൻ ഉപയോഗത്തിനായി പാഠങ്ങൾ ബ്രൗസർ കാഷിൽ സൂക്ഷിക്കുന്നു. ഞങ്ങളുടെ സെർവർ സാധാരണ വെബ് സെർവർ ലോഗുകൾ (IP വിലാസം, അഭ്യർത്ഥിച്ച പേജ്, സമയം) സൂക്ഷിക്കുന്നു; ദുരുപയോഗം തടയാനും പ്രശ്നങ്ങൾ പരിഹരിക്കാനും മാത്രം.</p>
<h2>അക്കൗണ്ട് ഉണ്ടാക്കിയാൽ</h2><ul><li>ഇമെയിൽ വിലാസവും പേരും.</li><li>പാസ്‌വേഡ് - ഹാഷ് ചെയ്ത രൂപത്തിൽ മാത്രം; യഥാർത്ഥ പാസ്‌വേഡ് ഞങ്ങൾ കാണുന്നില്ല.</li><li>സൈൻ-ഇൻ സെഷനുകൾ (ഹാഷ് ചെയ്ത ടോക്കൺ, ബ്രൗസർ വിവരം, കാലാവധി).</li><li>പഠന പുരോഗതി - പൂർത്തിയാക്കിയ പാഠങ്ങൾ, ക്വിസ് സ്കോറുകൾ, ബുക്ക്മാർക്കുകൾ - ഉപകരണങ്ങൾ തമ്മിൽ സമന്വയിപ്പിക്കാൻ.</li><li>മോക്ക് ടെസ്റ്റ് പേപ്പറുകളും ഫലങ്ങളും.</li></ul>
<h2>അക്കൗണ്ട് ആർക്കൊക്കെ കാണാം</h2><p>സേവനം നടത്താനും ദുരുപയോഗം തടയാനുമായി iDrive അഡ്മിനിസ്ട്രേറ്റർമാർക്ക് നിങ്ങളുടെ പേര്, ഇമെയിൽ, സൈൻ-ഇൻ രീതി, ചേർന്നതും അവസാനം സൈൻ ഇൻ ചെയ്തതുമായ സമയം, പുരോഗതിയുടെയും ടെസ്റ്റ് ഫലങ്ങളുടെയും ചുരുക്കം എന്നിവ കാണാം. അവർക്ക് ഒരു അക്കൗണ്ട് തടയാനും എല്ലാ ഉപകരണങ്ങളിൽ നിന്നും സൈൻ ഔട്ട് ചെയ്യാനും ഇല്ലാതാക്കാനും കഴിയും. പാസ്‌വേഡ് അവർക്കും കാണാനാവില്ല.</p>
<h2>Google സൈൻ-ഇൻ</h2><p>Google ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യുമ്പോൾ Google നിങ്ങളുടെ ഇമെയിലും പേരും ഞങ്ങൾക്ക് നൽകുന്നു. Google-ന്റെ സ്വന്തം സ്വകാര്യതാ നയം അവിടെ ബാധകമാണ്.</p>
<h2>AI ഇൻസ്ട്രക്ടർ</h2><p>AI ഇൻസ്ട്രക്ടറോട് ചോദിക്കുന്ന ചോദ്യം, ബന്ധപ്പെട്ട iDrive പാഠഭാഗങ്ങൾക്കൊപ്പം ഉത്തരം തയ്യാറാക്കാനായി OpenRouter വഴി ഒരു AI മോഡൽ ദാതാവിന് അയക്കുന്നു. നിങ്ങളുടെ പേരോ ഇമെയിലോ അയക്കുന്നില്ല. ചോദ്യങ്ങളിൽ വ്യക്തിപരമായ വിവരങ്ങൾ ഉൾപ്പെടുത്തരുത്.</p>
{an}
<h2>ഞങ്ങൾ ചെയ്യാത്തത്</h2><p>നിങ്ങളുടെ വിവരങ്ങൾ ഞങ്ങൾ വിൽക്കുന്നില്ല. സേവനം നടത്താൻ ആവശ്യമുള്ളതിനപ്പുറം ആരുമായും പങ്കിടുന്നില്ല.</p>
<h2>നിങ്ങളുടെ വിവരങ്ങൾ ഇല്ലാതാക്കൽ</h2><p>സൈൻ ഇൻ ചെയ്ത് “പുരോഗതി” പേജിലെ “അക്കൗണ്ട് ഇല്ലാതാക്കുക” ഉപയോഗിക്കുക. നിങ്ങളുടെ അക്കൗണ്ട്, സെഷനുകൾ, പുരോഗതി എന്നിവ ഉടനെ ഇല്ലാതാകും; ടെസ്റ്റ് ഫലങ്ങളിൽ നിന്ന് നിങ്ങളുമായുള്ള ബന്ധം നീക്കം ചെയ്യും. ബ്രൗസറിലെ വിവരങ്ങൾ ബ്രൗസർ ക്രമീകരണങ്ങളിൽ നിന്ന് സൈറ്റ് ഡാറ്റ മായ്ച്ച് നീക്കാം.</p>{_contact(lang)}"""
        return t, d, b
    t = "Privacy policy"
    d = "What iDrive stores about you, why it is needed, who else sees it, and how to delete your account and data."
    an = ("<h2>Analytics</h2><p>We use Google Analytics / Google Ads to understand how the site is used and to measure our ads. They set Google cookies and send Google the pages you visit, your device type and approximate location. If you arrived from an ad, the ad click id is kept in your browser and, if you create an account, with your account.</p>"
          if ga else "<h2>Analytics</h2><p>iDrive does not currently use analytics or ad tracking. If that changes, this page will be updated first.</p>")
    b = f"""<h1>{t}</h1><p class="answer">{d} Last updated: {UPDATED}.</p>
<h2>Without an account</h2><p>If you use iDrive without signing in, your progress, language and theme are kept only in your browser (local storage), and lessons are cached in your browser for offline use. Our server keeps ordinary web server logs (IP address, page requested, time) to prevent abuse and fix problems.</p>
<h2>If you create an account</h2><ul><li>Your email address and name.</li><li>Your password - only as a salted hash; we never see the password itself.</li><li>Sign-in sessions (a hashed token, your browser's user agent, and an expiry).</li><li>Your learning progress - lessons completed, quiz scores, bookmarks - so it syncs across devices.</li><li>Mock test papers and results.</li></ul>
<h2>Who can see your account</h2><p>To run the service and deal with abuse, iDrive administrators can see your name, email, how you sign in, when you joined and last signed in, and a summary of your progress and test results. They can block an account, sign it out on every device, or delete it. They cannot see your password either.</p>
<h2>Google sign-in</h2><p>If you sign in with Google, Google shares your email and name with us. Google's own privacy policy applies to that step.</p>
<h2>AI instructor</h2><p>A question you ask the AI instructor is sent, with the relevant iDrive lesson extracts, through OpenRouter to an AI model provider to write the answer. Your name and email are not sent. Please don't put personal details in questions.</p>
{an}
<h2>What we don't do</h2><p>We do not sell your data, and we do not share it with anyone beyond what is needed to run the service.</p>
<h2>Deleting your data</h2><p>Sign in and use “Delete account” on the Progress page. Your account, sessions and progress are deleted immediately, and your test results are detached from you. Data in your browser can be removed by clearing site data in your browser settings.</p>{_contact(lang)}"""
    return t, d, b


def _terms(lang: str) -> tuple[str, str, str]:
    if lang == "ml":
        t = "ഉപയോഗ നിബന്ധനകൾ"
        d = "iDrive പഠനത്തിനുള്ള ഒരു സൗജന്യ സഹായിയാണ്; ഔദ്യോഗിക നിയമോപദേശമോ ലൈസൻസ് ടെസ്റ്റോ അല്ല."
        b = f"""<h1>{t}</h1><p class="answer">{d} അവസാനം പുതുക്കിയത്: {UPDATED}.</p>
<h2>പഠനത്തിന് മാത്രം</h2><p>iDrive-ലെ ഉള്ളടക്കം വിദ്യാഭ്യാസ ആവശ്യത്തിനുള്ളതാണ്. ഞങ്ങൾ കൃത്യത ഉറപ്പാക്കാൻ ശ്രമിക്കുന്നുണ്ടെങ്കിലും നിയമങ്ങളും വിജ്ഞാപനങ്ങളും മാറാം. ഔദ്യോഗിക വിവരങ്ങൾക്ക് സർക്കാർ ഉറവിടങ്ങളെയും റോഡിൽ സ്ഥാപിച്ചിട്ടുള്ള ചിഹ്നങ്ങളെയും ആശ്രയിക്കുക. റോഡിലെ നിങ്ങളുടെ തീരുമാനങ്ങൾക്ക് നിങ്ങൾ തന്നെയാണ് ഉത്തരവാദി.</p>
<h2>മോക്ക് ടെസ്റ്റുകൾ</h2><p>മോക്ക് ടെസ്റ്റിൽ ജയിക്കുന്നത് ഔദ്യോഗിക ടെസ്റ്റിൽ ജയിക്കുമെന്ന് ഉറപ്പ് നൽകുന്നില്ല.</p>
<h2>AI ഉത്തരങ്ങൾ</h2><p>AI ഇൻസ്ട്രക്ടറുടെ ഉത്തരങ്ങൾ തെറ്റാകാം. പ്രധാനപ്പെട്ട കാര്യങ്ങൾ ഉറവിടങ്ങളിൽ പരിശോധിക്കുക.</p>
<h2>അക്കൗണ്ട്</h2><p>ഒരാൾക്ക് ഒരു അക്കൗണ്ട് ഉപയോഗിക്കുക, പാസ്‌വേഡ് സുരക്ഷിതമായി സൂക്ഷിക്കുക. സേവനം ദുരുപയോഗം ചെയ്യുകയോ (ഉദാ. ഓട്ടോമേറ്റഡ് സ്ക്രാപ്പിങ്, മറ്റുള്ളവരുടെ ഉപയോഗം തടസ്സപ്പെടുത്തൽ) ചെയ്താൽ അക്കൗണ്ട് നിർത്തിവെക്കാം. എപ്പോൾ വേണമെങ്കിലും നിങ്ങൾക്ക് അക്കൗണ്ട് ഇല്ലാതാക്കാം.</p>
<h2>ഉള്ളടക്കം</h2><p>iDrive-ന്റെ പാഠങ്ങളും ചിത്രീകരണങ്ങളും സ്വന്തം പഠനത്തിനായി ഉപയോഗിക്കാം. ലിങ്ക് നൽകി ഉദ്ധരിക്കുന്നത് സ്വാഗതം. 3D കാർ മോഡൽ Khronos Group-ന്റേതാണ് (CC BY 4.0).</p>
<h2>മാറ്റങ്ങൾ</h2><p>ഈ നിബന്ധനകൾ മാറിയേക്കാം; മാറ്റം വരുമ്പോൾ മുകളിലെ തീയതി പുതുക്കും.</p>{_contact(lang)}"""
        return t, d, b
    t = "Terms of use"
    d = "iDrive is a free study aid. It is not legal advice and not the official licence test."
    b = f"""<h1>{t}</h1><p class="answer">{d} Last updated: {UPDATED}.</p>
<h2>For learning only</h2><p>iDrive's content is for education. We work to keep it accurate, but laws and notifications change. Rely on official government sources and on the signs actually posted on the road. You are responsible for how you drive.</p>
<h2>Mock tests</h2><p>Passing a mock test here does not guarantee passing the official test.</p>
<h2>AI answers</h2><p>The AI instructor can be wrong. Check anything important against the sources.</p>
<h2>Your account</h2><p>Use one account per person and keep your password safe. We may suspend accounts that abuse the service (for example automated scraping or disrupting others). You can delete your account at any time.</p>
<h2>Content</h2><p>You may use iDrive's lessons and illustrations for your own study, and you are welcome to quote them with a link. The 3D car model is by the Khronos Group (CC BY 4.0).</p>
<h2>Changes</h2><p>These terms may change; the date above is updated when they do.</p>{_contact(lang)}"""
    return t, d, b


def _install(lang: str) -> tuple[str, str, str]:
    play = get_settings().play_store_url
    if lang == "ml":
        t = "iDrive ഇൻസ്റ്റാൾ ചെയ്യുക"
        d = "iDrive ഫോണിലോ കമ്പ്യൂട്ടറിലോ ആപ്പായി ഇൻസ്റ്റാൾ ചെയ്യാം; ഇൻസ്റ്റാൾ ചെയ്ത ശേഷം പാഠങ്ങൾ ഓഫ്‌ലൈനിലും ലഭ്യമാണ്."
        p = f'<h2>Android - Google Play</h2><p><a class="btn" href="{_e(play)}" rel="noopener">Google Play-യിൽ നേടുക</a></p>' if play else ""
        b = f"""<h1>{t}</h1><p class="answer">{d}</p>{p}
<h2>Android (Chrome)</h2><ol><li>Chrome-ൽ idrive.ibhax.com തുറക്കുക.</li><li>മുകളിലെ ഇൻസ്റ്റാൾ ബട്ടൺ അല്ലെങ്കിൽ ⋮ മെനുവിലെ “ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക” തിരഞ്ഞെടുക്കുക.</li></ol>
<h2>iPhone, iPad (Safari)</h2><ol><li>Safari-യിൽ സൈറ്റ് തുറക്കുക.</li><li>ഷെയർ ബട്ടൺ അമർത്തി “Add to Home Screen” തിരഞ്ഞെടുക്കുക.</li></ol>
<h2>കമ്പ്യൂട്ടർ (Chrome, Edge)</h2><p>വിലാസ ബാറിലെ ഇൻസ്റ്റാൾ ഐക്കൺ ക്ലിക്ക് ചെയ്യുക. Mac Safari-യിൽ File › Add to Dock.</p>"""
        return t, d, b
    t = "Install iDrive"
    d = "Install iDrive as an app on your phone or computer; once installed, lessons also work offline."
    p = f'<h2>Android - Google Play</h2><p><a class="btn" href="{_e(play)}" rel="noopener">Get it on Google Play</a></p>' if play else ""
    b = f"""<h1>{t}</h1><p class="answer">{d}</p>{p}
<h2>Android (Chrome)</h2><ol><li>Open idrive.ibhax.com in Chrome.</li><li>Tap the install button at the top, or “Install app” in the ⋮ menu.</li></ol>
<h2>iPhone and iPad (Safari)</h2><ol><li>Open the site in Safari.</li><li>Tap Share, then “Add to Home Screen”.</li></ol>
<h2>Computer (Chrome, Edge)</h2><p>Click the install icon in the address bar. In Safari on a Mac, use File › Add to Dock.</p>"""
    return t, d, b


def _additional_policy(name: str, lang: str) -> tuple[str, str, str]:
    labels = {
        "acceptable-use": ("Acceptable Use Policy", "Rules for using iDrive responsibly."),
        "cookies": ("Cookies & Storage Policy", "How iDrive uses browser storage and essential cookies."),
        "refunds": ("Refund Policy", "Information about payments, cancellations and refunds on iDrive."),
        "security": ("Security", "How iDrive protects accounts and handles security reports."),
        "data-rights": ("GDPR & Data Rights", "Your rights to access, correct, export or delete personal data."),
    }
    title, desc = labels[name]
    bodies = {
        "acceptable-use": "<h2>Permitted use</h2><p>Use iDrive as an independent educational aid for learning driving theory and road safety. You must comply with applicable laws and respect the rights and safety of other people.</p><h2>Prohibited conduct</h2><ul><li>Do not use the service to harass, threaten, deceive or harm others.</li><li>Do not attempt unauthorized access, scrape or overload the service, bypass access controls, or interfere with other learners.</li><li>Do not upload or submit content that infringes another person's rights or contains unlawful material.</li><li>Do not misuse the AI instructor to generate harmful or unlawful instructions.</li></ul><h2>Learning and road safety</h2><p>iDrive is not a substitute for official instructions, qualified driver training, posted road signs or directions from authorized officers. Always follow real-world road conditions and current law.</p><h2>Enforcement</h2><p>We may restrict or suspend access where necessary to protect the service, users or comply with law.</p>",
        "cookies": "<h2>Browser storage</h2><p>iDrive stores selected preferences such as language, theme and learning progress in browser storage. If you sign in, account progress is synchronized with the service. The app may cache supported lessons and assets so they remain available offline.</p><h2>Essential cookies</h2><p>Authentication and session features may use cookies or similar browser technologies to keep your account signed in and protect requests. Clearing or blocking these may sign you out or limit functionality.</p><h2>Analytics</h2><p>Any analytics or advertising measurement currently enabled on this installation is described in the Privacy Policy. Browser controls can be used to clear or restrict stored data.</p>",
        "refunds": "<h2>Current service</h2><p>iDrive is presented as a free driving-theory learning aid. If a paid feature or purchase is introduced, the price, billing period, cancellation process and applicable refund terms will be shown before payment.</p><h2>Payment queries</h2><p>For a payment that you believe was charged incorrectly, contact the service using the contact details in the Privacy Policy and include the transaction reference. We will review the details and respond in accordance with applicable consumer law and the terms shown at checkout.</p><h2>Legal rights</h2><p>Nothing in this policy limits any mandatory rights you may have under applicable consumer-protection law.</p>",
        "security": "<h2>Protecting accounts</h2><p>iDrive uses authenticated sessions and server-side authorization for account features. Passwords are stored as salted hashes rather than in plaintext. Traffic is served over HTTPS.</p><h2>Data and access</h2><p>Access to account information is limited to service operation, support and abuse prevention. See the Privacy Policy for the information stored and how to request deletion.</p><h2>Report a vulnerability</h2><p>If you discover a security issue, report it using the contact address in the Privacy Policy. Include the affected page or endpoint and concise reproduction steps. Do not access other users' data, disrupt availability or publicly disclose an unremediated issue.</p><h2>Limitations</h2><p>No internet service can guarantee absolute security. Keep your password and devices secure and sign out on shared devices.</p>",
        "data-rights": "<h2>Your choices and rights</h2><p>Depending on the law that applies to you, you may be able to request access to personal information, correction of inaccurate information, deletion, restriction of processing, or a copy of data you provided. You may also object to certain processing or withdraw consent where consent is the legal basis.</p><h2>How to make a request</h2><p>Use the account deletion control where available or contact us using the details in the Privacy Policy. Tell us which right you wish to exercise and the account email address. We may ask for reasonable verification before acting.</p><h2>Response and retention</h2><p>We will respond within the timeframe required by applicable law. Some records may need to be retained for security, legal, accounting or dispute-resolution purposes.</p><h2>Complaints</h2><p>You may lodge a complaint with the data-protection authority competent for your location.</p>",
    }
    updated = f'<p class="answer">{desc} Last updated: {UPDATED}.</p>'
    body = f'<h1>{title}</h1>{updated}{bodies[name]}'
    if lang == "ml":
        body = f'<h1>{title}</h1>{updated}<p>ഈ നയത്തിന്റെ നിലവിലെ പതിപ്പ് വ്യക്തതയ്ക്കായി ഇംഗ്ലീഷിലാണ് നൽകിയിരിക്കുന്നത്. ഇംഗ്ലീഷ് പതിപ്പാണ് നിയന്ത്രക പതിപ്പ്.</p>{bodies[name]}'
    body += _contact(lang)
    return title, desc, body


_PAGES = {"about": _about, "privacy": _privacy, "terms": _terms, "install": _install,
          "acceptable-use": lambda lang: _additional_policy("acceptable-use", lang),
          "cookies": lambda lang: _additional_policy("cookies", lang),
          "refunds": lambda lang: _additional_policy("refunds", lang),
          "security": lambda lang: _additional_policy("security", lang),
          "data-rights": lambda lang: _additional_policy("data-rights", lang)}


@lru_cache(maxsize=1)
def _translations() -> dict:
    path = Path(__file__).resolve().parents[1] / "data" / "trust_translations.json"
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def render(name: str, lang: str) -> Optional[tuple[str, str, str]]:
    if name not in _PAGES:
        return None
    if lang == "ml":
        return _PAGES[name]("ml")
    locale = lang if lang in ("en", "ta", "hi", "kn", "te") else "en"
    page = _translations().get("pages", {}).get(name, {}).get(locale)
    if not page:
        return _PAGES[name]("en")
    blocks = _translations().get("blocks", {})
    body = page["body"]
    body = body.replace("{{ANALYTICS_BLOCK}}", blocks.get("analytics_on" if (get_settings().ga_measurement_id or get_settings().ads_id) else "analytics_off", {}).get(locale, ""))
    play = get_settings().play_store_url
    play_html = blocks.get("play", {}).get(locale, "").replace("{{PLAY_URL}}", _e(play)) if play else ""
    body = body.replace("{{PLAY_BLOCK}}", play_html)
    mail = get_settings().contact_email
    contact_html = blocks.get("contact", {}).get(locale, "").replace("{{EMAIL}}", _e(mail)) if mail else ""
    body = body.replace("{{CONTACT_BLOCK}}", contact_html)
    return page["title"], page["description"], body
