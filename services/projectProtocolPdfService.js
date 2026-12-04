// Eigenständiges Drucklayout für vorbereitete Protokolle, ohne erfundene Ausführungsdaten.
function writeProjectProtocol(doc,{kind,project={},settings={},entry={},template={},areas=[],drawLogo=()=>{},drawSignature=()=>{}}){
  const x=48,w=doc.page.width-96,bottom=doc.page.height-78;
  const isAcceptance=kind==='abnahme',title=isAcceptance?'VOB-Abnahmeprotokoll':'Einweisungsprotokoll';
  let page=0;
  function text(value,xx,yy,width,size=9,bold=false,height=38){doc.fillColor('#172334').font(bold?'Helvetica-Bold':'Helvetica').fontSize(size).text(String(value??''),xx,yy,{width,height,ellipsis:true});}
  function header(){page++;doc.y=48;drawLogo({x:doc.page.width-158,y:43,width:110,height:34});text(title,x,48,w-120,19,true);text('ENTWURF · Termin, Ergebnis und Unterschriften noch zu ergänzen',x,78,w,8);doc.moveTo(x,99).lineTo(x+w,99).strokeColor('#ccd4df').stroke();doc.y=114;}
  function room(height){if(doc.y+height>bottom){doc.addPage();header();}}
  function heading(label){room(34);const top=doc.y+6;text(label,x,top,w,10,true);doc.y=top+22;}
  function field(label,value='',height=48,placeholder=true){room(height);const top=doc.y;doc.rect(x,top,w,height).lineWidth(.5).strokeColor('#ccd4df').stroke();text(label,x+9,top+7,w-18,7);if(value)text(value,x+9,top+20,w-18,9,false,height-23);else if(placeholder)text('Offen',x+9,top+20,w-18,8);doc.y=top+height;}
  function paragraph(value){if(!value)return;doc.font('Helvetica').fontSize(8);const h=Math.min(75,doc.heightOfString(value,{width:w}));room(h+22);const top=doc.y+8;doc.fillColor('#526174').text(value,x,top,{width:w,height:h,ellipsis:true});doc.y=top+h+12;}
  function options(values){for(const value of values){room(23);const top=doc.y;doc.rect(x+8,top+2,8,8).lineWidth(.7).strokeColor('#526174').stroke();text(value,x+25,top,w-32,8);doc.y=top+20;}}
  function signatures(){heading('Unterschriften nach tatsächlicher Durchführung');field(isAcceptance?'Für den Auftraggeber · Name / Funktion / Unterschrift':'Eingewiesene Person(en) · Name / Funktion / Unterschrift','',58,false);room(58);const ownTop=doc.y;field(isAcceptance?'Für den Auftragnehmer · Name / Funktion / Unterschrift':'Einweisende Person · Name / Funktion / Unterschrift','',58,false);drawSignature({x:x+9,y:ownTop+22,width:180,height:28});}
  header();heading('Projekt und Leistungsumfang');
  field('Projekt / Projektnummer',[project.projektname,project.projektnummer].filter(Boolean).join(' · '));
  field('Liegenschaft / Baustelle',[project.liegenschaft,project.baustellenadresse||project.adresse].filter(Boolean).join(' · '));
  field('Auftraggeber',project.auftraggeber);
  field('Auftragnehmer / ausführende Firma',typeof project.auftragnehmer==='string'?project.auftragnehmer:'');
  const creator=settings.ersteller||{};field('Erstellerfirma · aus den Firmenstammdaten',[creator.firma,creator.anschrift||creator.strasse,[creator.plz,creator.ort].filter(Boolean).join(' ')].filter(Boolean).join(' · '),58);
  const subject=entry.dokumenttyp==='Kapitel'?areas.join(' · '):[entry.leistungsbereich,entry.titel].filter(v=>v&&v!=='Allgemein').join(' · ');
  field('Anlage / Leistung · Umfang beim Termin bestätigen',subject||project.baumassnahme);
  field('Vertrag / Auftrag · maßgebliche Vertragsgrundlage',project.auftragsnummer||project.vertragsnummer||'');
  paragraph(isAcceptance?'VOB/B-Bezug nur bei entsprechender vertraglicher Vereinbarung. Dieses vorbereitete Formular erklärt keine Abnahme und setzt keine Fristen in Gang.':'Vorbereitung für die vertraglich vereinbarte Einweisung. Dieses Formular bestätigt weder einen durchgeführten Termin noch eine rechtsgeschäftliche Abnahme.');
  const configured=[...new Set((entry.dokumenttyp==='Kapitel'?areas:[entry.leistungsbereich,...(entry.leistungsbereiche||[])]).filter(Boolean).map(area=>template.leistungsbereichFormulare?.[area]?.text||template.leistungsbereichTexte?.[area]).filter(Boolean))].join('\n');
  paragraph(configured||template.bodyText);
  doc.addPage();header();heading(isAcceptance?'Termin und Beteiligte':'Einweisungstermin und Beteiligte');
  field('Ort / Datum / Uhrzeit');field('Teilnehmende · Name, Firma, Funktion');
  if(isAcceptance){
    heading('Art und Ergebnis · erst beim Termin auswählen');
    options(['Abnahme der Gesamtleistung','Teilabnahme · abgegrenzten Leistungsumfang oben eintragen','Abnahme erklärt','Abnahme unter nachstehenden Vorbehalten erklärt','Abnahme verweigert · Begründung unten']);
    field('Festgestellte Mängel · Ort / Beschreibung / vereinbarte Beseitigungsfrist','',62);
    field('Vorbehalte wegen bekannter Mängel / Vertragsstrafe','',48);
    field('Einwendungen des Auftragnehmers / weitere Vereinbarungen','',48);
    field('Übergebene Unterlagen / Anlagen zum Protokoll','',43);
  }else{
    heading('Behandelte Themen · erst nach Durchführung markieren');
    options(['Anlagenübersicht und bestimmungsgemäße Verwendung','Bedienung / Schalten / Zugang und Zuständigkeiten','Störungen, Notfallmaßnahmen und sicherer Betrieb','Wartung, Instandhaltung und erforderliche Prüfungen','Dokumentation und Herstelleranleitungen übergeben / erläutert']);
    field('Tatsächlich behandelte Anlagen / Themen / übergebene Unterlagen','',52);
    field('Offene Fragen / Einschränkungen / weitere Einweisungstermine','',52);
    paragraph('Die Unterschriften dokumentieren ausschließlich die eingetragene Einweisung. Sie ersetzen weder eine technische Prüfung noch die gesonderte Abnahme.');
  }
  signatures();
  const range=doc.bufferedPageRange();
  for(let i=range.start;i<range.start+range.count;i++){doc.switchToPage(i);text(`${title} · Entwurf · ${i+1} / ${range.count}`,x,doc.page.height-59,w,7);}
}
module.exports={writeProjectProtocol};
