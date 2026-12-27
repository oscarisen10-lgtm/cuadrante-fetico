// Permisos del convenio de ANGED (Grandes Almacenes), artículo 37 «Licencias
// retribuidas», según el texto publicado en el BOE del 9-jun-2023 (BOE-A-2023-13740).
// Solo valen para quien trabaja en una de sus empresas; el resto ve
// LICENCIAS_ET_CATEGORIES (el mínimo legal del Estatuto).
//
// El título de cada permiso lleva SU APARTADO del artículo (A, B, C…) para poder
// contrastarlo con el BOE. Ojo al tocar esto: los apartados E y F son permisos
// independientes, NO entran en la bolsa de 5 días del apartado H (estuvieron mal
// clasificados hasta el 22-ago-2026).
//
// Todos exigen previo aviso y justificación, y se retribuyen con el Salario Base
// de Grupo más los complementos personales.
//
// EL ESTATUTO ES EL MÍNIMO (decisión de Óscar, 15-dic-2026, al revisar el Estatuto
// actualizado a 25-nov-2026): el convenio puede mejorarlo, nunca recortarlo. Donde
// hoy da más que este convenio de 2023, el permiso ya enseña lo del Estatuto, y su
// `aviso` cuenta qué decía el convenio y por qué no es eso lo que ves (se pinta como
// recuadro ámbar en LicenciasView). Los permisos del Estatuto que el convenio no
// recoge se añaden al final, en LICENCIAS_CATEGORIES.
const CONVENIO_ANGED = [
  {
    id: "familiares",
    title: "1. Salud y Acontecimientos Familiares",
    subtitle: "Artículo 37, apartados A, B, C, D y F del convenio, con los mínimos del Estatuto.",
    items: [
      {
        title: "Asistencia a Consultorio Médico (Art. 37.A)",
        duracion: "El tiempo preciso.",
        requisito: "Que por razón de enfermedad necesites acudir a consulta médica en horas que coincidan con tu jornada. Vale tanto la medicina pública como la privada, siempre que el facultativo esté habilitado.",
        documentacion: "Justificante de la consulta con el visado del facultativo."
      },
      {
        title: "Matrimonio o Registro de Pareja de Hecho (Art. 37.B del convenio y 37.3.a del Estatuto)",
        duracion: "15 días naturales. El cómputo empieza en tu primer día laborable.",
        requisito: "Celebración del matrimonio o inscripción oficial como pareja de hecho. Si es matrimonio, se le puede sumar 1 día hábil más de la bolsa del apartado H.",
        documentacion: "Certificado o libro de familia que acredite el enlace, o certificación de la inscripción como pareja de hecho.",
        aviso: "El convenio solo habla de matrimonio. El Estatuto (art. 37.3.a), que es el mínimo, da los mismos 15 días por registrarse como pareja de hecho."
      },
      {
        title: "Accidente o Enfermedad Grave, Hospitalización o Intervención (Art. 37.C y 37.D del convenio y 37.3.b del Estatuto)",
        duracion: "5 días hábiles.",
        requisito: "Accidente o enfermedad graves, hospitalización, o intervención quirúrgica sin hospitalización que precise reposo domiciliario. Alcanza a tu cónyuge o pareja de hecho, a tus parientes hasta el 2º grado de consanguinidad o afinidad (incluido el familiar consanguíneo de tu pareja de hecho) y a cualquier otra persona que conviva contigo y necesite tu cuidado efectivo.",
        documentacion: "Parte de hospitalización o justificante médico donde conste la gravedad o la necesidad de reposo.",
        aviso: "El convenio da 5 días hábiles por accidente grave u hospitalización, pero solo 3 por enfermedad grave (5 si te desplazas más de 300 km), y no recoge la intervención sin hospitalización, la pareja de hecho ni a quien convive contigo. El Estatuto (art. 37.3.b), que es el mínimo, da 5 días en todos estos casos, y eso es lo que ves aquí."
      },
      {
        title: "Fallecimiento de Familiares (Art. 37.D del convenio y 37.3.b bis del Estatuto)",
        duracion: "10 días laborables por tu cónyuge, tu pareja de hecho, tus padres o tus hijos. 3 días hábiles por el resto de parientes hasta el 2º grado (suegros, yernos y nueras, abuelos, nietos, hermanos y cuñados), o 5 si necesitas desplazarte. Por un hermano o hermana puedes llegar a 5 aunque no te desplaces, sumando 2 días de la bolsa del apartado H.",
        requisito: "Fallecimiento de tu cónyuge, tu pareja de hecho o parientes hasta el 2º grado de consanguinidad o afinidad. Puedes empezar a disfrutarlo cuando quieras dentro de las 4 semanas siguientes al fallecimiento.",
        documentacion: "Certificado de defunción. Para la ampliación, justificante del desplazamiento.",
        aviso: "El convenio da 3 días hábiles (5 con un desplazamiento de más de 300 km, o saliendo de una isla, de Ceuta o de Melilla) y, por cónyuge, padres, hijos o hermanos, hasta 2 más de la bolsa, con un máximo de 5. El Estatuto (art. 37.3.b bis), que es el mínimo, da hoy 10 días laborables por cónyuge, pareja, padres o hijos, amplía a 5 con cualquier desplazamiento que necesites, sin exigir 300 km, y te deja empezar dentro de las 4 semanas siguientes. Aquí ves lo que te es más favorable."
      },
      {
        title: "Matrimonio de Parientes (Art. 37.F)",
        duracion: "1 día hábil.",
        requisito: "Boda de parientes hasta el 2º grado de consanguinidad o afinidad.",
        documentacion: "Certificado o invitación oficial que acredite el enlace."
      }
    ]
  },
  {
    id: "traslado-estudios",
    title: "2. Traslado y Estudios",
    subtitle: "Artículo 37, apartados E y G del convenio.",
    items: [
      {
        title: "Traslado del Domicilio Habitual (Art. 37.E)",
        duracion: "1 día hábil.",
        requisito: "Mudanza de tu vivienda de residencia habitual.",
        documentacion: "Certificado de empadronamiento, contrato de alquiler o factura de la empresa de mudanzas."
      },
      {
        title: "Exámenes Finales de Estudios Oficiales (Art. 37.G)",
        duracion: "Las horas precisas para concurrir al examen.",
        requisito: "Exámenes finales, cursando estudios de carácter oficial o académico.",
        documentacion: "Justificación administrativa del centro que avale la solicitud."
      }
    ]
  },
  {
    id: "especiales",
    title: "3. Bolsa Anual de 5 Días (Art. 37.H)",
    subtitle: "Estos cinco supuestos comparten un tope conjunto: sumándolos todos, nunca puedes pasar de 5 días al año. Cada uno tiene además su propio límite.",
    items: [
      {
        title: "Ampliación por Fallecimiento de un Hermano o Hermana (Art. 37.H.1)",
        duracion: "Hasta 2 días hábiles.",
        requisito: "Fallecimiento de un hermano o hermana por consanguinidad, cuando no necesitas desplazarte: se suman a los 3 días del apartado D, hasta 5 en total. Si te desplazas, el Estatuto ya te da esos 5 sin gastar la bolsa.",
        documentacion: "Certificado de defunción.",
        aviso: "El convenio prevé esta ampliación también por tu cónyuge, tus padres o tus hijos, pero por ellos ya no te hace falta: el Estatuto (art. 37.3.b bis), que es el mínimo, da 10 días laborables, más que el máximo de 5 de esta ampliación (ver el permiso por fallecimiento)."
      },
      {
        title: "Firma Notarial para Compra de Vivienda (Art. 37.H.2)",
        duracion: "1 día al año.",
        requisito: "Firma de documentos notariales necesarios para la adquisición de vivienda, siempre que tengas que hacerlo personalmente y coincida con tu horario de trabajo.",
        documentacion: "Justificante de presencia expedido por la notaría."
      },
      {
        title: "Acompañamiento a Urgencias Médicas (Art. 37.H.3)",
        duracion: "Hasta 8 horas al año.",
        requisito: "Acompañar a hijos/as menores de 15 años a una urgencia médica no previsible que coincida con tu horario. Alternativamente, puedes usar esas horas para acompañar a familiares de 1er grado dependientes o mayores de 70 años.",
        documentacion: "Justificante con el visado del facultativo, acreditando la urgencia y el tiempo empleado."
      },
      {
        title: "Día Adicional por Matrimonio Propio (Art. 37.H.4)",
        duracion: "1 día hábil.",
        requisito: "Tu propio matrimonio. Es acumulable a los 15 días naturales del apartado B.",
        documentacion: "Certificado o libro de familia que acredite el enlace."
      },
      {
        title: "Examen del Permiso de Conducir (Art. 37.H.5)",
        duracion: "1 día.",
        requisito: "Examen para la obtención por PRIMERA vez del permiso de conducir, siempre que coincida con tu horario de trabajo.",
        documentacion: "Justificante de asistencia al examen expedido por la DGT o la autoescuela."
      }
    ]
  },
  {
    id: "conciliacion",
    title: "4. Conciliación y Salud",
    items: [
      {
        title: "Exámenes Prenatales, Preparación al Parto y Adopción (Art. 37.3.f del Estatuto)",
        duracion: "El tiempo indispensable, sin tope de horas.",
        requisito: "Exámenes prenatales y cursos de técnicas de preparación al parto, y asistencia a sesiones informativas y preparación de informes psicosociales previos a la declaración de idoneidad en procesos de adopción, guarda o acogimiento. Siempre que deban celebrarse dentro de tu jornada laboral.",
        documentacion: "Justificante de asistencia expedido por el centro sanitario o el organismo competente.",
        aviso: "El convenio los mete en la bolsa de 20 horas al año. El Estatuto (art. 37.3.f), que es el mínimo, da el tiempo indispensable sin tope, así que no gastan esa bolsa."
      },
      {
        title: "Bolsa de 20 horas (Acompañamiento Médico)",
        duracion: "Hasta 20 horas anuales.",
        requisito: "Acompañar a consultas médicas a familiares de 1er grado (padres o hijos) dependientes o mayores de 70 años.",
        documentacion: "Justificante de asistencia a la consulta médica o prueba diagnóstica con visado del facultativo.",
        aviso: "El convenio usa también esta bolsa para los exámenes prenatales y la preparación al parto, pero para eso el Estatuto te da el tiempo indispensable sin gastarla (ver el permiso de exámenes prenatales)."
      },
      {
        title: "Cuidado del Lactante (Art. 37.4 del Estatuto)",
        duracion: "1 hora diaria (divisible en dos fracciones) hasta que el hijo o hija cumpla 9 meses, o media hora menos de jornada. Puede acumularse en jornadas completas (aprox. 14-16 días laborables). Si los dos progenitores lo disfrutan con la misma duración y régimen, se extiende hasta los 12 meses, con reducción proporcional del salario desde el noveno. En partos, adopciones o acogimientos múltiples, aumenta en proporción.",
        requisito: "Cuidado de hijo o hija menor de 9 meses, también en adopción, guarda o acogimiento. Elegir la forma, también acumularlo, es decisión tuya, y es un derecho individual: no se puede ceder al otro progenitor.",
        documentacion: "Libro de familia o certificado de nacimiento.",
        aviso: "Lo que añade el Estatuto (art. 37.4), que es el mínimo, a lo que recoge el convenio: la reducción de media hora, la ampliación hasta los 12 meses y el aumento en partos múltiples."
      }
    ]
  },
  {
    id: "deberes",
    title: "5. Cumplimiento de Deberes",
    items: [
      {
        title: "Deber Inexcusable Público y Personal",
        duracion: "El tiempo indispensable.",
        requisito: "Citaciones judiciales (testigo, perito), ejercicio del voto, renovación de DNI si no es posible fuera de horario, o asistencia a mesas electorales.",
        documentacion: "Citación oficial o certificado de asistencia expedido por el organismo competente."
      }
    ]
  }
];

// ─── Permisos del ESTATUTO DE LOS TRABAJADORES ──────────────────────────────
// Lo que ve quien trabaja fuera de ANGED: de su convenio no sabemos nada, así que
// se le enseña el MÍNIMO LEGAL, que le aplica seguro trabaje donde trabaje. Su
// convenio puede mejorarlo (nunca recortarlo), y de eso avisa LICENCIAS_ET_NOTA.
// Cada permiso lleva su artículo en el título para que pueda comprobarlo.
//
// Revisado el 15-dic-2026 contra el texto del BOE «Norma al día» del Estatuto,
// última modificación 25-nov-2026 (boe.es/biblioteca_juridica, PUB-DT-2026-139):
// el duelo pasa a 10 días laborables (padres, hijos, pareja) o 3 (+2 con
// desplazamiento) y entran los permisos 37.3.g, h e i.
export const LICENCIAS_ET_CATEGORIES = [
  {
    id: "et-familiares",
    title: "1. Permisos por Motivos Personales y Familiares",
    subtitle: "Artículos 37.3 y 37.9 del Estatuto de los Trabajadores.",
    items: [
      {
        title: "Matrimonio o Registro de Pareja de Hecho (Art. 37.3.a)",
        duracion: "15 días naturales. Si el enlace cae en un día no laborable para ti, el cómputo empieza el primer día hábil siguiente.",
        requisito: "Celebración del matrimonio o inscripción oficial como pareja de hecho.",
        documentacion: "Certificado de matrimonio o certificación de inscripción en el registro de parejas de hecho."
      },
      {
        title: "Accidente o Enfermedad Grave, Hospitalización o Intervención (Art. 37.3.b)",
        duracion: "5 días.",
        requisito: "Accidente o enfermedad graves, hospitalización, o intervención quirúrgica sin hospitalización que precise reposo domiciliario. Alcanza al cónyuge o pareja de hecho, a los familiares hasta el 2º grado por consanguinidad o afinidad (incluido el familiar consanguíneo de la pareja de hecho) y a cualquier otra persona que conviva contigo en el mismo domicilio y necesite tu cuidado efectivo.",
        documentacion: "Justificante médico o parte de hospitalización o intervención donde conste la gravedad o la necesidad de reposo."
      },
      {
        title: "Fallecimiento de Familiar: Permiso por Duelo (Art. 37.3.b bis)",
        duracion: "10 días laborables por tu cónyuge, tu pareja de hecho, tus padres o tus hijos. 3 días laborables por el resto de parientes hasta el 2º grado (suegros, yernos y nueras, abuelos, nietos, hermanos y cuñados), ampliables a 5 si necesitas desplazarte.",
        requisito: "Fallecimiento del cónyuge, la pareja de hecho o parientes hasta el 2º grado de consanguinidad o afinidad. Puedes empezar a disfrutarlo cuando quieras dentro de las 4 semanas siguientes al fallecimiento. Tu convenio puede permitir, además, cogerlo en días sueltos dentro de esas 4 semanas.",
        documentacion: "Certificado de defunción. Para la ampliación, justificante del desplazamiento."
      },
      {
        title: "Traslado del Domicilio Habitual (Art. 37.3.c)",
        duracion: "1 día.",
        requisito: "Mudanza de tu vivienda de residencia habitual.",
        documentacion: "Certificado de empadronamiento, contrato de alquiler o factura de la empresa de mudanzas."
      },
      {
        title: "Exámenes Prenatales, Preparación al Parto y Adopción (Art. 37.3.f)",
        duracion: "El tiempo indispensable.",
        requisito: "Exámenes prenatales y cursos de técnicas de preparación al parto, y asistencia a sesiones informativas y preparación de informes psicosociales previos a la declaración de idoneidad en procesos de adopción, guarda o acogimiento. Siempre que deban celebrarse dentro de tu jornada laboral.",
        documentacion: "Justificante de asistencia expedido por el centro sanitario o el organismo competente."
      },
      {
        id: "et-catastrofe",
        title: "Imposibilidad de Llegar al Trabajo por Catástrofe o Riesgo Grave (Art. 37.3.g)",
        duracion: "Hasta 4 días. Si la situación continúa, el permiso se alarga hasta que desaparezca, aunque a partir de ahí la empresa puede aplicar un ERTE por fuerza mayor.",
        requisito: "No poder llegar a tu centro de trabajo, o circular por las vías necesarias para ir, por las recomendaciones, limitaciones o prohibiciones de desplazamiento de las autoridades, o por una situación de riesgo grave e inminente, como una catástrofe o un fenómeno meteorológico adverso. Si tu puesto lo permite, la empresa puede ponerte a teletrabajar en lugar de darte el permiso.",
        documentacion: "Aviso de las autoridades o justificante de la situación que te impidió desplazarte."
      },
      {
        id: "et-donacion",
        title: "Donación de Órganos o Tejidos (Art. 37.3.h)",
        duracion: "El tiempo indispensable.",
        requisito: "Actos preparatorios de la donación de órganos o tejidos, siempre que deban hacerse dentro de tu jornada laboral.",
        documentacion: "Justificante de asistencia expedido por el centro sanitario."
      },
      {
        id: "et-ayuda-morir",
        title: "Acompañamiento en la Prestación de Ayuda para Morir (Art. 37.3.i)",
        duracion: "1 día: el día en que se realiza la prestación.",
        requisito: "Haber sido designado por la persona que recibe la prestación de ayuda para morir (Ley Orgánica 3/2021, de regulación de la eutanasia) para acompañarla en ese momento.",
        documentacion: "Justificante del centro o del equipo sanitario que realiza la prestación."
      },
      {
        id: "et-fuerza-mayor",
        title: "Fuerza Mayor por Motivos Familiares Urgentes (Art. 37.9)",
        duracion: "Las horas equivalentes a un máximo de 4 días al año.",
        requisito: "Motivos familiares urgentes e imprevisibles, por enfermedad o accidente de familiares o personas convivientes, que hagan indispensable tu presencia inmediata.",
        documentacion: "Justificación posterior que acredite la urgencia."
      }
    ]
  },
  {
    id: "et-lactante",
    title: "2. Cuidado del Lactante y Nacimiento",
    subtitle: "Artículos 37.4 y 37.5 del Estatuto de los Trabajadores.",
    items: [
      {
        title: "Cuidado del Lactante (Art. 37.4)",
        duracion: "Hasta que el hijo o hija cumpla 9 meses. Se extiende hasta los 12 meses, con reducción proporcional del salario a partir del noveno, si ambos progenitores lo disfrutan con la misma duración y régimen. En partos, adopciones o acogimientos múltiples, el permiso aumenta en proporción.",
        requisito: "Puedes cogerlo de tres formas: 1 hora de ausencia al día (divisible en dos fracciones), reducción de media hora de la jornada, o acumulado en jornadas completas. Elegir la forma, también la acumulación, es decisión tuya. Es un derecho individual: no se puede ceder al otro progenitor.",
        documentacion: "Libro de familia o certificado de nacimiento."
      },
      {
        id: "et-prematuro",
        title: "Nacimiento Prematuro u Hospitalización tras el Parto (Art. 37.5)",
        duracion: "1 hora al día retribuida mientras dure la hospitalización.",
        requisito: "Nacimiento prematuro u hospitalización del recién nacido después del parto. Además tienes derecho a reducir la jornada hasta 2 horas más, estas con reducción proporcional del salario.",
        documentacion: "Informe o justificante de hospitalización expedido por el centro sanitario."
      }
    ]
  },
  {
    id: "et-deberes",
    title: "3. Deberes Públicos, Judiciales y Representación Sindical",
    items: [
      {
        title: "Deber Inexcusable de Carácter Público y Personal (Art. 37.3.d)",
        duracion: "El tiempo indispensable.",
        requisito: "Ir a votar, comparecer en juicio como testigo o perito, formar parte de una mesa electoral o de un jurado popular, o renovar el DNI cuando sea obligatorio, siempre que coincida con tu jornada.",
        documentacion: "Citación oficial o certificado de asistencia expedido por el organismo competente."
      },
      {
        id: "et-sindical",
        title: "Funciones Sindicales o de Representación (Art. 37.3.e y Art. 68.e)",
        duracion: "El tiempo indispensable para desempeñarlas. Los delegados de personal y los miembros del comité de empresa disponen además de un crédito de entre 15 y 40 horas mensuales retribuidas, según el tamaño de la plantilla.",
        requisito: "Desempeño de funciones sindicales o de representación del personal, como las comisiones negociadoras de convenios colectivos.",
        documentacion: "Convocatoria o certificado del sindicato o del órgano de representación."
      }
    ]
  },
  {
    id: "et-formacion",
    title: "4. Formación y Desarrollo Profesional",
    subtitle: "Artículo 23 del Estatuto de los Trabajadores.",
    items: [
      {
        title: "Concurrencia a Exámenes (Art. 23.1.a)",
        duracion: "El tiempo necesario para acudir al examen.",
        requisito: "Cursar con regularidad estudios para la obtención de un título académico o profesional.",
        documentacion: "Certificado de matrícula y justificante de asistencia al examen sellado por el centro de estudios."
      },
      {
        id: "et-formacion",
        title: "Formación Profesional Vinculada al Puesto (Art. 23.3)",
        duracion: "20 horas anuales, acumulables por periodos de hasta 5 años.",
        requisito: "Formación profesional vinculada a la actividad de la empresa, para quien tenga al menos un año de antigüedad.",
        documentacion: "Justificante de matrícula o de asistencia al curso."
      }
    ]
  }
];

// Los permisos del Estatuto que el convenio de ANGED no recoge: le corresponden
// igual, porque el Estatuto es el mínimo. Son los MISMOS objetos de la lista del
// Estatuto, para que una corrección valga para las dos.
const delEstatuto = (id) => {
  const permiso = LICENCIAS_ET_CATEGORIES.flatMap((c) => c.items).find((i) => i.id === id);
  if (!permiso) throw new Error(`Permiso del Estatuto desconocido: ${id}`);
  return permiso;
};

// Lo que ve quien trabaja en una empresa de ANGED: su convenio, con los mínimos del
// Estatuto ya aplicados, y al final lo que el convenio no trae.
export const LICENCIAS_CATEGORIES = [
  ...CONVENIO_ANGED,
  {
    id: "anged-estatuto",
    title: "6. Otros Permisos del Estatuto de los Trabajadores",
    subtitle: "El convenio no los recoge, pero te corresponden igual: el Estatuto es el mínimo.",
    items: ["et-catastrofe", "et-donacion", "et-ayuda-morir", "et-fuerza-mayor", "et-prematuro", "et-sindical", "et-formacion"].map(delEstatuto),
  },
];

// Aviso que acompaña SIEMPRE a los permisos del convenio de ANGED.
export const LICENCIAS_ANGED_NOTA =
  "Estos son los permisos de tu convenio con los mínimos del Estatuto de los Trabajadores ya aplicados: el convenio puede mejorarlos, pero nunca recortarlos. Donde el Estatuto te da más que el convenio, ves lo del Estatuto y te explicamos la diferencia en el propio permiso. Al final tienes los permisos del Estatuto que el convenio no recoge. Todos exigen previo aviso y justificación.";

// Aviso que acompaña SIEMPRE a los permisos del Estatuto: son un suelo, no un
// techo. Es la diferencia importante respecto a la lista del convenio de ANGED.
export const LICENCIAS_ET_NOTA =
  "Estos permisos son el mínimo legal que fija el Estatuto de los Trabajadores, así que te corresponden trabajes donde trabajes. El convenio colectivo de tu sector o de tu empresa puede mejorarlos o ampliarlos, pero nunca recortarlos: conviene que lo consultes, porque puede que te toque más de lo que ves aquí. Todos exigen previo aviso y justificación.";

export const GRADOS_CONSANGUINIDAD = [
  {
    grado: "Primer Grado",
    consanguinidad: "Padres e hijos.",
    afinidad: "Cónyuge o pareja de hecho, suegros (padres del cónyuge) y nueras/yernos (cónyuges de los hijos)."
  },
  {
    grado: "Segundo Grado",
    consanguinidad: "Abuelos, nietos y hermanos.",
    afinidad: "Cuñados (hermanos del cónyuge o cónyuges de los hermanos) y abuelos del cónyuge."
  },
  {
    grado: "Tercer Grado",
    consanguinidad: "Tíos, sobrinos, bisabuelos y biznietos.",
    afinidad: "Tíos y sobrinos del cónyuge."
  },
  {
    grado: "Cuarto Grado",
    consanguinidad: "Primos hermanos."
  }
];
