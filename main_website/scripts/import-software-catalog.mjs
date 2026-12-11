/** Import all public records from OEG's official software catalogue.
 * Usage: node scripts/import-software-catalog.mjs /path/to/software_catalog-main
 * Download ZIP from https://codeload.github.com/oeg-upm/software_catalog/zip/refs/heads/main
 * Source snapshot used for initial import: bb8245bfc352a31772a2acc17ac823cdfa20ac0f.
 * Source HTML is parsed as data only; it is never evaluated or published.
 */
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {load} from 'cheerio';
const sourceDirectory=path.resolve(process.argv[2]||'/tmp/oeg-catalog-import/software_catalog-main');
const catalogRepository='https://github.com/oeg-upm/software_catalog';
const catalogCommit=process.env.OEG_CATALOG_COMMIT||'bb8245bfc352a31772a2acc17ac823cdfa20ac0f';
const catalogUpdatedAt=process.env.OEG_CATALOG_DATE||'2026-12-05';
const cards=JSON.parse(readFileSync(path.join(sourceDirectory,'cards_data.json'),'utf8'));
if(!Array.isArray(cards)||!cards.length)throw Error('cards_data.json must be a non-empty array');
const bi=(en,es)=>({en,es});
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,d)=>writeFileSync(p,JSON.stringify(d,null,2)+'\n');
const safeUrl=value=>{try{const u=new URL(String(value));return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}};
const normaliseUrl=value=>String(value||'').replace(/^http:/,'https:').replace(/\.git$/,'').replace(/\/$/,'').toLowerCase();
const normaliseName=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const slug=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// Original bilingual editorial summaries. Named technologies and acronyms are retained.
const editorial=`
bimerr-obxml|Transformations and semantic mappings for BIMERR occupant-behaviour XML data.|Transformaciones y mapeos semánticos para datos XML de comportamiento de ocupantes en BIMERR.
dia-conversational-agent|Development resources for the UPM Artificial Intelligence Department’s conversational agent.|Recursos de desarrollo del agente conversacional del Departamento de Inteligencia Artificial de la UPM.
Instituto-Estudios-Fiscales-ontologias|Ontology development for the Instituto de Estudios Fiscales.|Desarrollo de ontologías para el Instituto de Estudios Fiscales.
term-rag|Terminology-aware retrieval augmented generation for Spanish legal texts.|Generación aumentada por recuperación con terminología para textos jurídicos en español.
kehio|Java annotations that connect object attributes with RDF identifiers and triples.|Anotaciones Java para conectar atributos de objetos con identificadores y triples RDF.
github-action-sparql|A GitHub Action for submitting queries to a SPARQL endpoint.|Una acción de GitHub para enviar consultas a un endpoint SPARQL.
websiteFooterLogos|Reusable HTML footer containing the OEG, UPM and School of Computing identities.|Pie HTML reutilizable con las identidades de OEG, UPM y la Escuela de Informática.
soca|Tools for building browsable software catalogues from an organisation’s repositories.|Herramientas para crear catálogos navegables de software a partir de repositorios de una organización.
agora-wot|Python tools for describing and discovering resources on the Web of Things.|Herramientas Python para describir y descubrir recursos en la Web de las Cosas.
cogito_data_repository|Demonstration datasets and supporting resources for COGITO.|Conjuntos de datos de demostración y recursos de apoyo de COGITO.
terminology-utils|Utilities for processing terminology and working with text corpora.|Utilidades para procesar terminología y trabajar con corpus textuales.
website-geo|Source code for publishing the geo.linkeddata.es website.|Código fuente para publicar el sitio web geo.linkeddata.es.
esuk|Research on enriching text summaries with knowledge graphs.|Investigación sobre el enriquecimiento de resúmenes textuales mediante grafos de conocimiento.
PODIO|An ontology for describing how political discourse circulates through digital media.|Una ontología para describir la difusión del discurso político en medios digitales.
LuckyLook|A research tool for recommending scientific journals.|Una herramienta de investigación para recomendar revistas científicas.
llm4oe-slr|Research materials for a systematic review of language models in ontology engineering.|Materiales de una revisión sistemática sobre modelos de lenguaje en ingeniería ontológica.
dataeuropa-analysis|Analysis materials associated with the European data.europa.eu portal.|Materiales de análisis asociados al portal europeo data.europa.eu.
morph-rdb|Virtual access to relational data through RDF and R2RML mappings.|Acceso virtual a datos relacionales mediante RDF y mapeos R2RML.
Devos|A tool for producing compact overviews of an ontology.|Una herramienta para generar una visión sintética de una ontología.
sparql-query-demo|A lightweight demonstration interface for queries against a selected SPARQL endpoint.|Una interfaz de demostración para consultar un endpoint SPARQL seleccionado.
Conceptual-Mapping|A vocabulary for describing conceptual mappings and their components.|Un vocabulario para describir mapeos conceptuales y sus componentes.
RDF-to-text-Validation-Framework|Notebooks and research resources for evaluating RDF-to-text workflows.|Cuadernos y recursos de investigación para evaluar procesos de generación de texto desde RDF.
rsfc-action|GitHub automation for running Research Software FAIRness Checks.|Automatización en GitHub para ejecutar Research Software FAIRness Checks.
vocab.linkeddata.es|Tools and content for publishing a catalogue of semantic vocabularies.|Herramientas y contenidos para publicar un catálogo de vocabularios semánticos.
Morph-OME|A browser-based editor for creating mappings between data and semantic models.|Un editor web para crear mapeos entre datos y modelos semánticos.
software_benchmark_demo|An interactive demonstration of fine-tuned SciBERT models on research corpora.|Una demostración interactiva de modelos SciBERT ajustados sobre corpus de investigación.
lynx-py|A Python client for accessing services from the Lynx project.|Un cliente Python para acceder a los servicios del proyecto Lynx.
BenchmarkingML4KGEmodelcards|Benchmark materials for machine-learning knowledge-graph embedding model cards.|Materiales de evaluación para fichas de modelos de embeddings de grafos de conocimiento.
github-action-morph-kgc|Automated knowledge-graph generation in GitHub using Morph-KGC and RML mappings.|Generación automatizada de grafos de conocimiento en GitHub con Morph-KGC y mapeos RML.
drugs4covid19-kg|Resources for constructing and using the Drugs4Covid knowledge graph.|Recursos para construir y utilizar el grafo de conocimiento de Drugs4Covid.
Software-Quality-Observatory-Orchestrator|Workflow orchestration for the assessment of research software quality.|Orquestación de procesos de evaluación de calidad del software de investigación.
Cloud_Helio_Adapter|An adapter for connecting live JSON data with Helio services.|Un adaptador para conectar datos JSON en tiempo real con servicios Helio.
rdf-star-generation|Research examples for generating RDF-star from heterogeneous sources.|Ejemplos de investigación para generar RDF-star desde fuentes heterogéneas.
WAugNER|Wikipedia-based augmentation for named-entity recognition datasets.|Ampliación de conjuntos de datos de reconocimiento de entidades mediante Wikipedia.
Jarsomatic|Repository-triggered execution of applications when selected files change.|Ejecución de aplicaciones vinculada a cambios en archivos de un repositorio.
hydrontology|Development resources for the Hydrontology semantic model.|Recursos de desarrollo del modelo semántico Hydrontology.
3xtudio|A visual web environment for authoring RML mappings.|Un entorno web visual para crear mapeos RML.
PoliticEsChallenge|Code and experiments associated with the PoliticEsChallenge research challenge.|Código y experimentos asociados al reto de investigación PoliticEsChallenge.
modelos-ia|A web environment for managing customised artificial-intelligence models.|Un entorno web para gestionar modelos personalizados de inteligencia artificial.
drugs4covid19web|Website source and presentation resources for Drugs4Covid.|Código del sitio web y recursos de presentación de Drugs4Covid.
solarchem-corpus|A scientific corpus for evaluating question answering in solar chemistry.|Un corpus científico para evaluar sistemas de respuesta a preguntas en química solar.
cogito_final_thing_manager|A modular device and resource manager developed for COGITO.|Un gestor modular de dispositivos y recursos desarrollado para COGITO.
DBpedia-downloader|Utilities for retrieving datasets from DBpedia.|Utilidades para descargar conjuntos de datos de DBpedia.
map4rdf|Map-based exploration of linked geospatial information from SPARQL endpoints.|Exploración cartográfica de información geoespacial enlazada desde endpoints SPARQL.
telegram-dataset-builder|Research dataset construction from public Telegram channel messages.|Construcción de conjuntos de datos de investigación a partir de canales públicos de Telegram.
t5-spanish-news-summarization|Research resources for T5-based summarisation of Spanish news.|Recursos de investigación para resumir noticias en español mediante T5.
helio|A framework for integrating heterogeneous sources and publishing linked RDF data.|Un framework para integrar fuentes heterogéneas y publicar datos RDF enlazados.
helio-framework|Framework components supporting Helio’s semantic data integration toolchain.|Componentes de framework para la cadena de herramientas de integración semántica Helio.
SendEmailWebApp|A small web application providing a form-based email workflow.|Una aplicación web con un proceso de correo electrónico basado en formularios.
DIoT|Materials for the International Workshop on Discovery in the Internet of Things.|Materiales del taller internacional sobre descubrimiento en el Internet de las Cosas.
solar-ui|Annotation and validation interfaces for the SolarChem research workflow.|Interfaces de anotación y validación del proceso de investigación SolarChem.
finterm|Language-model tools for financial terminology extraction and linking to Wikidata.|Herramientas de modelos de lenguaje para extraer terminología financiera y enlazarla con Wikidata.
MIRROR|Automatic production of R2RML mappings from relational database schemas.|Generación automática de mapeos R2RML desde esquemas de bases de datos relacionales.
solar-qa-ui|An interface for exploring and validating Solar QA results.|Una interfaz para explorar y validar los resultados de Solar QA.
software_catalog|The official catalogue of software repositories associated with OEG.|El catálogo oficial de repositorios de software asociados a OEG.
rag-qa-generator|Research code associated with question-answer generation and retrieval-augmented generation.|Código de investigación asociado a la generación de preguntas y respuestas con recuperación aumentada.
SMART-Protocols|An ontology for representing experimental protocols and their structure.|Una ontología para representar protocolos experimentales y su estructura.
easytv-semantic-annotator|Semantic annotation components for sign-language knowledge in EASYTV.|Componentes de anotación semántica del conocimiento de lengua de signos en EASYTV.
p2mc|A processing pipeline that turns scientific PDF papers into model cards.|Un proceso de transformación de artículos científicos PDF en fichas de modelos.
gtfs-homogeneisation-analysis|Research materials for harmonising public-transport data across Europe.|Materiales de investigación para armonizar datos de transporte público en Europa.
term2LD|Tools for converting terminology resources into linked, interoperable representations.|Herramientas para convertir recursos terminológicos en representaciones enlazadas e interoperables.
terminology-extractor|Spanish terminology extraction built on the JATE toolchain.|Extracción de terminología en español basada en la cadena de herramientas JATE.
find_ChatGPT_mentions|Detection scripts for identifying ChatGPT and Copilot references in LaTeX documents.|Scripts para identificar referencias a ChatGPT y Copilot en documentos LaTeX.
FAIR-Research-Object-API|An API for assessing FAIR characteristics of research objects.|Una API para evaluar las características FAIR de objetos de investigación.
LabSensingArduino|Arduino-related resources for the laboratory sensing environment.|Recursos relacionados con Arduino para el entorno de sensores del laboratorio.
PromptRankLib|Research library resources associated with PromptRank.|Recursos de biblioteca de investigación asociados a PromptRank.
GAP-KGE|Public research implementation associated with GAP-KGE.|Implementación pública de investigación asociada a GAP-KGE.
epw2rdf|Conversion of weather files in EPW format into RDF datasets.|Conversión de archivos meteorológicos EPW en conjuntos de datos RDF.
codemeta-crosswalk-mapping-methodology|Methodological resources for mappings and crosswalks involving CodeMeta.|Recursos metodológicos para mapeos y correspondencias relacionados con CodeMeta.
ROCrate_enrichment_service|A service for enriching the metadata of RO-Crate research packages.|Un servicio para enriquecer los metadatos de paquetes de investigación RO-Crate.
yarrrml-validation|Human-readable mapping representations and tools for their translation.|Representaciones legibles de mapeos y herramientas para su traducción.
webODE|The WebODE ontology-engineering suite and its historical implementation.|La suite de ingeniería ontológica WebODE y su implementación histórica.
fair-by-design-web|Guided web support for navigating phases of ontology engineering.|Apoyo web guiado para recorrer las fases de la ingeniería ontológica.
transforming-term-extraction-lib|Research library components for terminology extraction workflows.|Componentes de biblioteca de investigación para procesos de extracción terminológica.
DAOnt|A semantic representation of concepts associated with the EU Data Act.|Una representación semántica de conceptos relacionados con el Reglamento de Datos de la UE.
saref4grid|Research resources associated with the SAREF4GRID semantic model.|Recursos de investigación asociados al modelo semántico SAREF4GRID.
rmlc-statistic|Statistical and iteration components associated with RMLC mappings.|Componentes estadísticos y de iteración asociados a mapeos RMLC.
licensius|A collection of services for working with licence information.|Una colección de servicios para trabajar con información de licencias.
ssn-resource-center|Reference material for understanding and using the W3C Semantic Sensor Network ontology.|Material de referencia para comprender y utilizar la ontología Semantic Sensor Network del W3C.
BIMERR-KGG|Knowledge-graph generation components for the BIMERR project.|Componentes de generación de grafos de conocimiento del proyecto BIMERR.
devops-infra|An ontology network for describing infrastructure in DevOps environments.|Una red de ontologías para describir infraestructura en entornos DevOps.
oeg-upm.github.io|Source materials for the OEG development website.|Materiales de código fuente del sitio web de desarrollo de OEG.
r2rml-editor|Development resources for an editor of R2RML mappings.|Recursos de desarrollo de un editor de mapeos R2RML.
snap-docs|Technical documentation resources for SNAP.|Recursos de documentación técnica de SNAP.
coppola|A microservice for validating data payloads.|Un microservicio para validar cargas de datos.
fuzzy-c-means|An implementation of fuzzy c-means clustering.|Una implementación del algoritmo de agrupamiento fuzzy c-means.
helio-publisher|A web and REST interface for publishing data through the Helio integrator.|Una interfaz web y REST para publicar datos mediante el integrador Helio.
mapeathor|Translation of spreadsheet-authored mappings into R2RML, RML and YARRRML.|Traducción de mapeos creados en hojas de cálculo a R2RML, RML y YARRRML.
IPPCP-Ontology|An ontology for representing emissions data from the city of Zaragoza.|Una ontología para representar datos de emisiones de la ciudad de Zaragoza.
Massive-ROs-Creator|Research-object creation from searches in the Norwegian research data archive.|Creación de objetos de investigación desde búsquedas en el archivo noruego de datos científicos.
website|Source code used for publishing the official OEG website.|Código fuente utilizado para publicar el sitio web oficial de OEG.
termlex|Resources supporting the Termlex extension of the OntoLex-lemon model.|Recursos de apoyo a la extensión Termlex del modelo OntoLex-lemon.
saint-experiments-wp2-wp4|Semantic keyword-clustering experiments using language models and clustering techniques.|Experimentos de agrupamiento semántico de palabras clave con modelos de lenguaje y técnicas de clustering.
drugs4covid19-nlp|Annotation of drug and disease mentions in the CORD-19 research corpus.|Anotación de menciones de medicamentos y enfermedades en el corpus científico CORD-19.
BRATtoBIO|Conversion of annotations from BRAT format into BIO representations.|Conversión de anotaciones del formato BRAT a representaciones BIO.
declarative-functions|Definitions of declarative functions using the Function Ontology.|Definiciones de funciones declarativas mediante Function Ontology.
S4WATR|A semantic model for the representation of water-related knowledge.|Un modelo semántico para representar conocimiento relacionado con el agua.
tada-api|A web API around the TADA HDT-based entity annotation libraries.|Una API web para las bibliotecas de anotación de entidades TADA basadas en HDT.
DOI-Extractor-OEG|Tools for collecting publication names and DOI identifiers from OEG bibliographic sources.|Herramientas para recopilar títulos e identificadores DOI desde fuentes bibliográficas de OEG.
beto-covid-sentiment-analysis|Sentiment-analysis experiments applying the Spanish BETO language model to COVID-related material.|Experimentos de análisis de sentimiento con el modelo BETO en español sobre materiales de COVID.
oeg-service-status|Website resources for monitoring the availability of OEG services.|Recursos web para supervisar la disponibilidad de los servicios de OEG.
morph-kgc|Construction of RDF knowledge graphs from heterogeneous sources using RML mappings.|Construcción de grafos de conocimiento RDF desde fuentes heterogéneas mediante mapeos RML.
201612-clarityhackathon-upm|Public-service prototypes from the UPM–Zaragoza CLARITY hackathon team.|Prototipos de servicios públicos del equipo UPM–Zaragoza en el hackathon CLARITY.
geo-agreement|Research code for integrating and interpreting open geospatial data sources.|Código de investigación para integrar e interpretar fuentes de datos geoespaciales abiertos.
TPool|An asynchronous thread-pool implementation.|Una implementación de un pool de hilos asíncrono.
docker-freeling4|A containerised environment for the FreeLing 4 language-processing tools.|Un entorno en contenedor para las herramientas de procesamiento lingüístico FreeLing 4.
morph-streams|SPARQL-based query processing over sensor streams.|Procesamiento de consultas SPARQL sobre flujos de sensores.
ainn-userm|A user-management microservice for AI.nnotation.|Un microservicio de gestión de usuarios para AI.nnotation.
kg-reconstruction-eval|Research materials for evaluating reconstruction of RDF reification.|Materiales de investigación para evaluar la reconstrucción de reificación RDF.
subject_column_election|Selection of likely subject columns from multiple table-analysis suggestions.|Selección de columnas sujeto probables a partir de sugerencias de análisis de tablas.
web-oeg|Source code from an earlier version of the OEG website.|Código fuente de una versión anterior del sitio web de OEG.
shacl-owl-kcap-2025|Examples and tests studying the combined use of OWL and SHACL in ontology development.|Ejemplos y pruebas sobre el uso combinado de OWL y SHACL en desarrollo de ontologías.
helio-plugins|Extension components for the Helio framework.|Componentes de extensión del framework Helio.
PPool|A Python process-pool implementation with locking support.|Una implementación Python de un pool de procesos con mecanismos de bloqueo.
mgds-ids|Software components associated with MGDS IDS.|Componentes de software asociados a MGDS IDS.
hcommonk-anonymizer|Anonymisation-related code associated with HcommonK.|Código relacionado con anonimización en HcommonK.
tada-qq|Statistical annotation of numerical table columns using their distributions.|Anotación estadística de columnas numéricas mediante sus distribuciones.
kg-scenarios-eval|Materials for comparing knowledge-graph representations in different use scenarios.|Materiales para comparar representaciones de grafos en distintos escenarios de uso.
OWL-To-OAS-Specification|Specification resources for mappings between OWL models and OpenAPI.|Recursos de especificación para mapeos entre modelos OWL y OpenAPI.
solar-qa|A pipeline for annotating solar-chemistry experiments with the SolarChem model.|Un proceso de anotación de experimentos de química solar con el modelo SolarChem.
transmodel-ontology|An ontology representation of Transmodel supporting the NeTEx transport model.|Una representación ontológica de Transmodel para dar soporte al modelo de transporte NeTEx.
cogito-kgg|Knowledge-graph generation for the COGITO project.|Generación de grafos de conocimiento para el proyecto COGITO.
epw2csv|Conversion of weather data from EPW files to CSV tables.|Conversión de datos meteorológicos desde archivos EPW a tablas CSV.
doccano_formatter|Research utilities for converting annotation exports from Doccano.|Utilidades de investigación para convertir exportaciones de anotaciones de Doccano.
drugs4covid19|Tools for extracting structured knowledge from COVID-19 scientific publications.|Herramientas para extraer conocimiento estructurado de publicaciones científicas sobre COVID-19.
OntoRipple|Tools for managing changes across related knowledge-graph assets.|Herramientas para gestionar cambios en activos relacionados de grafos de conocimiento.
pytada-hdt-entity|Python bindings for the TADA HDT entity-annotation library.|Bindings Python para la biblioteca TADA de anotación de entidades con HDT.
rsfc|Research Software FAIRness Checks for assessing research software practices.|Research Software FAIRness Checks para evaluar prácticas de software de investigación.
bidirectional_paper_repository_scripts|Scripts and data supporting research into links between papers and software repositories.|Scripts y datos para investigar los vínculos entre artículos y repositorios de software.
software_classification|Corpus-building and classification resources for research-software categories.|Recursos de construcción de corpus y clasificación de categorías de software de investigación.
soel-site|Website source for the SOEL project on language models and ontology engineering.|Código web del proyecto SOEL sobre modelos de lenguaje e ingeniería ontológica.
wot-hive|A directory implementation aligned with the W3C Web of Things Discovery specification.|Una implementación de directorio conforme a la especificación W3C Web of Things Discovery.
fcm-cpp|A C++ library implementing fuzzy c-means clustering.|Una biblioteca C++ que implementa agrupamiento fuzzy c-means.
mi-urba-corpus|Synthetic complaint datasets for research on property and community management.|Conjuntos de quejas sintéticas para investigar administración de fincas y comunidades.
kge-domain|A formalisation of tasks, categories and domains in knowledge-graph embeddings.|Una formalización de tareas, categorías y dominios de embeddings de grafos de conocimiento.
Ethereum-Smart-Contract-Downloader|Utilities for retrieving smart-contract code from the Ethereum blockchain.|Utilidades para recuperar código de contratos inteligentes de la blockchain Ethereum.
BO2DM|Conversion resources connecting BIMERR ontologies with data models.|Recursos de conversión entre ontologías BIMERR y modelos de datos.
loom-ld|A web service for authoring and executing SPARQL-based linking rules.|Un servicio web para crear y ejecutar reglas de enlazado basadas en SPARQL.
lincedu.github.io|Website source for LINCEDU, the language technologies and knowledge representation education group.|Código web de LINCEDU, el grupo de innovación educativa en tecnologías del lenguaje y representación del conocimiento.
agora-docker|A Docker Compose environment for the AGORA discovery service.|Un entorno Docker Compose para el servicio de descubrimiento AGORA.
ontologia-miUrba|A semantic model for describing residential communities and comparing service costs.|Un modelo semántico para describir comunidades de vecinos y comparar costes de servicios.
IEBrain|Project resources connecting artificial-intelligence offerings and their marketplace.|Recursos de proyecto para conectar la oferta de inteligencia artificial y su mercado.
morph-website|The website source for the Morph virtual knowledge-graph tool suite.|El código del sitio web de la suite Morph de grafos de conocimiento virtuales.
agora-py|Python access to distributed linked data guided by ontologies.|Acceso desde Python a datos enlazados distribuidos guiado por ontologías.
cogito_thing_manager_module|A Thing Manager module for the COGITO software platform.|Un módulo Thing Manager de la plataforma de software COGITO.
vocabUpdates|Submission resources for adding ontologies to the linkeddata.es vocabulary catalogue.|Recursos de incorporación de ontologías al catálogo de vocabularios de linkeddata.es.
tada-hdt-entity|Semantic class annotation for entity columns using HDT knowledge sources.|Anotación de clases semánticas en columnas de entidades mediante fuentes HDT.
easysparql|A Python interface simplifying SPARQL access to knowledge graphs.|Una interfaz Python para simplificar el acceso SPARQL a grafos de conocimiento.
helio-materialiser|Materialisation of RDF from heterogeneous data sources within the Helio framework.|Materialización de RDF desde fuentes heterogéneas dentro del framework Helio.
OOPS|The source implementation of the OOPS! ontology pitfall scanner.|La implementación de OOPS!, la herramienta de detección de errores de diseño en ontologías.
odrl-lib|A Java dependency implementing concepts from the ODRL policy specification.|Una dependencia Java que implementa conceptos de la especificación de políticas ODRL.
OTALEX-C|Project materials associated with the OTALEX-C territorial-information initiative.|Materiales de proyecto asociados a la iniciativa de información territorial OTALEX-C.
LLD-Search|A search interface over multilingual dictionaries represented as Linked Data.|Una interfaz de búsqueda sobre diccionarios multilingües representados como Linked Data.
wot-jtd|A Java API for Web of Things Thing Descriptions.|Una API Java para descripciones de cosas en la Web de las Cosas.
rmldoc|A Python package for producing documentation from RML mappings.|Un paquete Python para generar documentación de mapeos RML.
eWoT|Components supporting semantically interoperable Internet of Things ecosystems.|Componentes para ecosistemas del Internet de las Cosas semánticamente interoperables.
confs-info|Submission dates for conferences and special issues related to the Semantic Web.|Fechas de envío de conferencias y números especiales relacionados con la Web Semántica.
spanish-termex|Research resources surveying terminology and keyword extraction in English and Spanish.|Recursos de investigación sobre extracción de terminología y palabras clave en inglés y español.
LinkedOpenDataINE|Semantic resources developed with Spain’s Instituto Nacional de Estadística.|Recursos semánticos desarrollados con el Instituto Nacional de Estadística de España.
spread-sheet-space-apis|An API wrapper for the Spread Sheet Space platform.|Un wrapper de API para la plataforma Spread Sheet Space.
lubm4obda|Benchmark resources for inference and metaknowledge in ontology-based data access.|Recursos de evaluación de inferencia y metaconocimiento en acceso a datos basado en ontologías.
rsecon26-codemeta|Workshop website resources for making research software FAIR with CodeMeta.|Recursos web del taller sobre software de investigación FAIR con CodeMeta.
bimerr-website|Website source for the BIMERR research project.|Código del sitio web del proyecto de investigación BIMERR.
astrea-web|Web and REST access to the Astrea SHACL-generation library.|Acceso web y REST a la biblioteca Astrea de generación de SHACL.
morph-gft|SPARQL access to Google Fusion Tables through R2RML mappings.|Acceso SPARQL a Google Fusion Tables mediante mapeos R2RML.
Themis|Test-case execution for checking one or more ontologies.|Ejecución de casos de prueba para verificar una o varias ontologías.
easytv-annotator|A sign-language annotation library developed for EASYTV.|Una biblioteca de anotación de lengua de signos desarrollada para EASYTV.
outlinejs|Visualisation of workflow outlines and roadmaps.|Visualización de esquemas y mapas de procesos de trabajo.
ontologia-ciberseguridad|Research resources for the classification and representation of cybersecurity-sector information.|Recursos de investigación para clasificar y representar información del sector de la ciberseguridad.
ttla|Research code for detecting data types and annotating semantic types in tables.|Código de investigación para detectar tipos de datos y anotar tipos semánticos en tablas.
tada-entity|Semantic annotation of columns containing entities in tabular datasets.|Anotación semántica de columnas de entidades en conjuntos de datos tabulares.
inesdata-ai-services|Deployment templates and administration materials for Kubeflow in INESData.|Plantillas de despliegue y materiales de administración de Kubeflow en INESData.
morph-kgc-docs|Technical documentation for the Morph-KGC knowledge-graph generator.|Documentación técnica del generador de grafos de conocimiento Morph-KGC.
docker-geokettle-x3geo|A container environment for GeoKettle and the TripleGeoKettle extension.|Un entorno en contenedor para GeoKettle y la extensión TripleGeoKettle.
LOT-resources|Companion resources for the LOT ontology-development methodology.|Recursos de apoyo a la metodología LOT de desarrollo de ontologías.
seed-sensors-oeg|Software and configuration resources for OEG laboratory sensors.|Recursos de software y configuración de sensores del laboratorio OEG.
foops_documentation_scripts|Scripts for generating JSON-LD and HTML catalogues for FOOPS!.|Scripts para generar catálogos JSON-LD y HTML de FOOPS!.
morph-skyline|Virtual knowledge-graph access for skyline query processing.|Acceso a grafos de conocimiento virtuales para procesar consultas skyline.
software_mentions_benchmark|A benchmark for evaluating identification of software mentions.|Un benchmark para evaluar la identificación de menciones de software.
tada-type-graph|Supporting code for building type graphs within TADA.|Código de apoyo para construir grafos de tipos dentro de TADA.
vkg-tutorial-eswc2019|Hands-on materials for the ESWC 2019 virtual knowledge-graphs tutorial.|Materiales prácticos del tutorial de grafos de conocimiento virtuales de ESWC 2019.
vicinity-ontologies|Ontologies for Internet of Things domains from the VICINITY project.|Ontologías de dominios del Internet de las Cosas del proyecto VICINITY.
cq4oe-benchmark|A benchmark for ontology-engineering tasks expressed through competency questions.|Un benchmark para tareas de ingeniería ontológica expresadas mediante preguntas de competencia.
ontology-BTN100|Ontology-development materials for the BTN100 geographic dataset.|Materiales de desarrollo ontológico del conjunto de datos geográficos BTN100.
inesdata-website|Website source for the INESData research project.|Código del sitio web del proyecto de investigación INESData.
pycpulimit|A Python interface for controlling process CPU use with cpulimit.|Una interfaz Python para controlar el uso de CPU de procesos mediante cpulimit.
tada-hdt-entity-experiment|Experimental workflows using the TADA HDT entity library.|Procesos experimentales con la biblioteca TADA de entidades HDT.
Articulos-HTML-Enlazado|Academic project resources for converting scientific papers into linked HTML.|Recursos de un proyecto académico para convertir artículos científicos en HTML enlazado.
drugs4covid19-cs|Citizen-science materials for validating Drugs4Covid AI results.|Materiales de ciencia ciudadana para validar resultados de IA de Drugs4Covid.
ai4labour|A web demonstration associated with the AI4Labour project.|Una demostración web asociada al proyecto AI4Labour.
ya2ro|Creation of research objects from compact YAML descriptions and linked research resources.|Creación de objetos de investigación desde descripciones YAML y recursos científicos enlazados.
biotea|Software and supporting materials for the Biotea project.|Software y materiales de apoyo del proyecto Biotea.
NEUROGRAPH|Implementation resources for recommendation modules in NEUROGRAPH.|Recursos de implementación de módulos de recomendación en NEUROGRAPH.
rsfc-service|A service interface for Research Software FAIRness Checks.|Una interfaz de servicio para Research Software FAIRness Checks.
ERA-SHACL-Benchmark|A benchmark for SHACL and SPARQL validation workflows.|Un benchmark de procesos de validación con SHACL y SPARQL.
pcake|A web application for exploring class–property distributions from a SPARQL endpoint.|Una aplicación web para explorar distribuciones de clases y propiedades desde un endpoint SPARQL.
astrea|Generation of SHACL shapes from OWL ontologies using declarative equivalence rules.|Generación de formas SHACL desde ontologías OWL mediante reglas declarativas de equivalencia.
coraq|Research resources for conversational question answering over open resources.|Recursos de investigación para respuesta conversacional a preguntas sobre recursos abiertos.
OWLChangeOntology|A vocabulary for representing changes to OWL ontologies.|Un vocabulario para representar cambios en ontologías OWL.
oatapi|Tools connecting ontology artefacts with application programming interfaces.|Herramientas para conectar artefactos ontológicos con interfaces de programación.
city4age|Project outputs and supporting materials associated with City4Age.|Resultados y materiales de apoyo asociados al proyecto City4Age.
maseo|A multi-agent approach to generating explainable ontologies.|Un enfoque multiagente para generar ontologías explicables.
covid19|Research contributions for analysing the COVID-19 Open Research Dataset.|Contribuciones de investigación para analizar COVID-19 Open Research Dataset.
cogito_wrapper_module|Preprocessing and Helio translation components for COGITO.|Componentes de preprocesamiento y traducción con Helio para COGITO.
tada-map-score|Semantic type scoring for table columns against a knowledge graph.|Puntuación de tipos semánticos de columnas de tablas frente a un grafo de conocimiento.
tada-hdt-numeric|Property annotation for numeric columns using HDT-compressed knowledge bases.|Anotación de propiedades en columnas numéricas con bases de conocimiento comprimidas en HDT.
btn100|Geographic data resources associated with Spain’s BTN100 base map.|Recursos de datos geográficos asociados a la base cartográfica BTN100 de España.
CJCyL|A web application associated with the Castilla y León open-data competition.|Una aplicación web asociada al concurso de datos abiertos de Castilla y León.
ainn-request|Request-and-response components for mappings in AI.nnotation.|Componentes de solicitudes y respuestas para mapeos en AI.nnotation.
GrOwEr|Research on ontology engineering with reusable ontology design patterns.|Investigación en ingeniería ontológica mediante patrones de diseño reutilizables.
delta-cims-monitor|Monitoring code for checking deployed CIM components and their health.|Código de supervisión para comprobar componentes CIM desplegados y su estado.
weather1|An ontology for representing weather phenomena.|Una ontología para representar fenómenos meteorológicos.
teresia-annotators|Development resources for the TeresIA annotation project.|Recursos de desarrollo del proyecto de anotación TeresIA.
kgc-tutorial-iswc2020|Hands-on materials for the ISWC 2020 knowledge-graph construction tutorial.|Materiales prácticos del tutorial de construcción de grafos de ISWC 2020.
ssspotter|A lightweight tool for spotting subject columns in tables.|Una herramienta ligera para detectar columnas sujeto en tablas.
solar-qa-eval|Evaluation resources for question answering in solar chemistry.|Recursos de evaluación de respuesta a preguntas en química solar.
inesdata-ml-schema|A vocabulary for describing datasets and models in INESData.|Un vocabulario para describir conjuntos de datos y modelos en INESData.
hola-si-protocol|Resources for the HOLA semantic interoperability protocol.|Recursos del protocolo HOLA de interoperabilidad semántica.
terminology-extractor-incibe|Cybersecurity terminology extraction based on JATE.|Extracción de terminología de ciberseguridad basada en JATE.
agora-ontos|Ontologies prepared for indexing within the AGORA ecosystem.|Ontologías preparadas para su indexación en el ecosistema AGORA.
geo.linkeddata.es-TripleGeoKettle|Integration resources for TripleGeo and GeoKettle in datos.ign.es.|Recursos de integración de TripleGeo y GeoKettle en datos.ign.es.
ner4soft|Corpora and experiments for named-entity recognition in code repositories and README files.|Corpus y experimentos de reconocimiento de entidades en repositorios de código y archivos README.
mappingpedia-userinterface|A user interface for the MappingPedia engine.|Una interfaz de usuario para el motor MappingPedia.
`.trim();
const summaries=new Map(editorial.split('\n').map(line=>{const [key,en,es]=line.split('|');return [key,bi(en,es)]}));
const topicNames={cellTower:['cell towers','torres de telecomunicaciones'],privacy:['privacy','privacidad'],biomass:['biomass','biomasa'],shipmentBiomass:['biomass shipments','transporte de biomasa'],VehicleCharger:['vehicle charging','carga de vehículos'],cow:['livestock','ganadería'],marketplace:['marketplaces','mercados de servicios'],energy:['energy','energía'],adapters:['adapters','adaptadores'],tourism:['tourism','turismo'],core:['core concepts','conceptos centrales'],mobility:['mobility','movilidad'],'Car-booking':['car booking','reserva de vehículos'],weather:['weather observations','observaciones meteorológicas'],'renovation-process':['renovation processes','procesos de renovación'],'renovation-measures':['renovation measures','medidas de renovación'],'health-security':['health and safety','salud y seguridad'],metadata:['metadata','metadatos'],'annotation-objects':['annotated information objects','objetos de información anotados'],'information-objects':['information objects','objetos de información'],building:['buildings','edificios'],'material-properties':['material properties','propiedades de materiales'],senML:['sensor measurements','mediciones de sensores'],kpi:['performance indicators','indicadores de rendimiento'],'occupant-behavior':['occupant behaviour','comportamiento de ocupantes'],resources:['resources','recursos'],iot:['the Internet of Things','el Internet de las Cosas'],'construction-process':['construction processes','procesos de construcción'],facility:['facilities','instalaciones'],quality:['quality','calidad'],safety:['safety','seguridad'],platform:['platforms','plataformas']};
function summary(card){if(summaries.has(card.name))return summaries.get(card.name);const name=card.name;
const family=name.match(/^(auroral|bimerr|cogito)-(.+?)(?:-ontology)?$/i);
if(family&&(card.isOntology||card.repoType==='ontology'||/ontology/i.test(card.description||''))){const topicKey=family[2].replace(/-ontology$/i,'');const [en,es]=topicNames[topicKey]||[topicKey.replace(/[-_]/g,' '),topicKey.replace(/[-_]/g,' ')];return bi(`A ${family[1].toUpperCase()} semantic vocabulary describing ${en}.`,`Un vocabulario semántico de ${family[1].toUpperCase()} para describir ${es}.`)}
if(name.startsWith('mappingpedia-engine')){const part=name.slice('mappingpedia-engine'.length).replace(/^-|-ws$/g,'');const module={datasets:['dataset management','gestión de conjuntos de datos'],mappings:['mapping management','gestión de mapeos'],executions:['execution management','gestión de ejecuciones'],commons:['shared engine components','componentes comunes del motor']}[part]||['engine services','servicios del motor'];return bi(`A MappingPedia component for ${module[0]}${name.endsWith('-ws')?' through a web-service interface':''}.`,`Un componente de MappingPedia para ${module[1]}${name.endsWith('-ws')?' mediante una interfaz de servicio web':''}.`)}
if(name==='mappingpedia-contents'||name==='mappingpedia-contents-test')return bi('Mapping definitions and supporting materials for the MappingPedia platform.','Definiciones de mapeos y materiales de apoyo de la plataforma MappingPedia.');
if(name==='tada-gam'||name==='tada-reduce-combine')return bi('Scalable components for scoring and combining semantic annotations of table columns.','Componentes escalables para puntuar y combinar anotaciones semánticas de columnas de tablas.');
if(/^(?:Ethereum|Solidity)(?:-ABI)?-ontology$/i.test(name))return bi(`A semantic vocabulary associated with ${name.replace(/-ontology$/i,'').replace(/-/g,' ')}.`,`Un vocabulario semántico asociado a ${name.replace(/-ontology$/i,'').replace(/-/g,' ')}.`);
const extra={
'WoT-DT-ontology':bi('Ontology resources connecting Web of Things descriptions and digital twins.','Recursos ontológicos que relacionan descripciones de la Web de las Cosas y gemelos digitales.'),
'ipfs-service':bi('Service implementation resources associated with IPFS.','Recursos de implementación de servicios asociados a IPFS.'),
'inesdata-map-editor':bi('Mapping-editor development resources for INESData.','Recursos de desarrollo del editor de mapeos de INESData.'),
'auroral-website':bi('Website source resources for the AURORAL project.','Recursos de código del sitio web del proyecto AURORAL.'),
'auroral-website-def':bi('Website-development materials associated with AURORAL.','Materiales de desarrollo web asociados a AURORAL.'),
'ontology-directory':bi('Directory resources associated with the publication of ontologies.','Recursos de directorio asociados a la publicación de ontologías.'),
'SancusDemo':bi('Demonstration resources associated with the Sancus project.','Recursos de demostración asociados al proyecto Sancus.'),
'bimerr-core':bi('Core semantic-model resources for the BIMERR project.','Recursos centrales de modelado semántico del proyecto BIMERR.'),
'bimerr-materials':bi('Mappings and transformations connecting BIMERR material definitions with RDF.','Mapeos y transformaciones para conectar definiciones de materiales de BIMERR con RDF.'),
'cogito-platform-ontology':bi('Semantic vocabulary resources for the COGITO platform.','Recursos de vocabulario semántico de la plataforma COGITO.'),
'things-manager-platform':bi('Implementation resources for the Things Manager platform.','Recursos de implementación de la plataforma Things Manager.'),
'transmodel-cq':bi('Competency-question resources associated with the Transmodel ontology.','Recursos de preguntas de competencia asociados a la ontología Transmodel.'),
'context-builder':bi('Context-building research components published in the OEG software catalogue.','Componentes de investigación para construcción de contextos publicados en el catálogo OEG.'),
'fairos-demo':bi('Demonstration materials associated with FAIR research objects.','Materiales de demostración asociados a objetos de investigación FAIR.'),
'agora-gw':bi('Gateway-related implementation resources for AGORA.','Recursos de implementación asociados al gateway de AGORA.'),
'easytv-annotator-webservice':bi('Web-service components for annotation workflows in EASYTV.','Componentes de servicio web para procesos de anotación en EASYTV.'),
'solar-ui':bi('User-interface resources supporting SolarChem research workflows.','Recursos de interfaz de usuario para procesos de investigación SolarChem.'),
'AURORAL_Conformance':bi('Resources associated with conformance work in the AURORAL project.','Recursos asociados a trabajos de conformidad en el proyecto AURORAL.'),
'cogito-relational_ddbb':bi('Relational-database components associated with COGITO.','Componentes de base de datos relacional asociados a COGITO.'),
'cogito-kgg-module':bi('A knowledge-graph generation module for COGITO.','Un módulo de generación de grafos de conocimiento para COGITO.'),
'morph-streams-web':bi('Web materials associated with the Morph-Streams toolchain.','Materiales web asociados a la cadena de herramientas Morph-Streams.'),
'drugs4covid19-vocab':bi('Vocabulary definitions supporting the Drugs4Covid knowledge ecosystem.','Definiciones de vocabulario de apoyo al ecosistema de conocimiento Drugs4Covid.'),
'OpenOEG':bi('Development resources for OpenOEG in the group’s public software catalogue.','Recursos de desarrollo de OpenOEG en el catálogo público de software del grupo.'),
'AURORAL_IA_Service':bi('Artificial-intelligence service resources associated with AURORAL.','Recursos de servicios de inteligencia artificial asociados a AURORAL.'),
'vocabTest':bi('Vocabulary-testing development resources published by OEG.','Recursos de desarrollo para pruebas de vocabularios publicados por OEG.'),
'mi-urba':bi('Research implementation resources associated with miUrba.','Recursos de implementación de investigación asociados a miUrba.'),
'bimerr-epw':bi('Weather-data processing components associated with BIMERR EPW resources.','Componentes de procesamiento meteorológico asociados a recursos EPW de BIMERR.'),
'bimerr_materials_table':bi('Materials-table resources associated with the BIMERR project.','Recursos de tablas de materiales asociados al proyecto BIMERR.'),
'mobility':bi('Mobility-related research resources in the OEG software catalogue.','Recursos de investigación sobre movilidad en el catálogo de software OEG.'),
'IVHackathonOpenDataCaceres-UPM':bi('Public research materials from the Cáceres–UPM open-data hackathon.','Materiales públicos del hackathon de datos abiertos Cáceres–UPM.'),
'virtuoso-triple-store':bi('Deployment and integration resources associated with a Virtuoso triple store.','Recursos de despliegue e integración asociados a un almacén de triples Virtuoso.'),
'INELOD-Catalogue':bi('Catalogue resources associated with the INE Linked Open Data initiative.','Recursos de catálogo asociados a la iniciativa de datos abiertos enlazados del INE.'),
'cogito-sparql':bi('SPARQL-related query resources for the COGITO project.','Recursos de consulta relacionados con SPARQL para el proyecto COGITO.'),
'TPDL2022_FAIROs':bi('Research materials associated with FAIR objects and TPDL 2022.','Materiales de investigación asociados a objetos FAIR y TPDL 2022.'),
'OpenRefineExtension_Transformation':bi('Transformation-extension development resources associated with OpenRefine.','Recursos de desarrollo de una extensión de transformación asociada a OpenRefine.'),
'JSONPath-to-SPARQL':bi('Research resources connecting JSONPath expressions with SPARQL.','Recursos de investigación que relacionan expresiones JSONPath con SPARQL.'),
'epw2rdf-contents':bi('Example content and supporting resources for EPW-to-RDF conversion.','Contenidos de ejemplo y recursos de apoyo a la conversión de EPW a RDF.'),
'Sancus':bi('Framework resources associated with fonts, CSS and SVG interfaces.','Recursos de framework asociados a fuentes e interfaces CSS y SVG.'),
'sqoo-eval':bi('Evaluation resources published in the OEG software catalogue as sqoo-eval.','Recursos de evaluación publicados en el catálogo de software OEG como sqoo-eval.'),
'github-action-pretty-yarrrml2rml':bi('GitHub automation resources for YARRRML-to-RML mapping workflows.','Recursos de automatización en GitHub para procesos de mapeo de YARRRML a RML.'),
'mobileage-platform-example':bi('Example platform materials associated with the MobileAge project.','Materiales de ejemplo de plataforma asociados al proyecto MobileAge.'),
'eelisa-lt-workshop':bi('Materials associated with an EELISA language-technologies workshop.','Materiales asociados a un taller EELISA de tecnologías del lenguaje.'),
'delta-ontology':bi('The semantic ontology developed in the DELTA project.','La ontología semántica desarrollada en el proyecto DELTA.'),
'DeltaCimApp':bi('Web-application presentation resources associated with DELTA CIM.','Recursos de presentación de aplicación web asociados a DELTA CIM.'),
'easytv-onto':bi('Ontology resources associated with the EASYTV project.','Recursos ontológicos asociados al proyecto EASYTV.'),
'keycloak-compose':bi('Container-composition resources associated with Keycloak.','Recursos de composición de contenedores asociados a Keycloak.'),
'sprint':bi('Development materials for the sprint repository in OEG’s public catalogue.','Materiales de desarrollo del repositorio sprint en el catálogo público de OEG.'),
'cogito-website':bi('Website development materials associated with COGITO.','Materiales de desarrollo web asociados a COGITO.'),
'FAIROS_DAMALOS_2023':bi('Research materials associated with FAIR objects and DAMALOS 2023.','Materiales de investigación asociados a objetos FAIR y DAMALOS 2023.'),
'AstreaRun':bi('Execution-related resources associated with Astrea.','Recursos de ejecución asociados a Astrea.'),
'morph-kgc-helm':bi('Helm deployment resources for the Morph-KGC knowledge-graph generator.','Recursos de despliegue con Helm del generador de grafos de conocimiento Morph-KGC.'),
'easytv-resources':bi('Supporting research resources associated with the EASYTV project.','Recursos de apoyo a la investigación asociados al proyecto EASYTV.'),
'teresia-brat-server':bi('BRAT server resources associated with the TeresIA annotation ecosystem.','Recursos del servidor BRAT asociados al ecosistema de anotación TeresIA.'),
'ainn-website':bi('Website development resources associated with AI.nnotation.','Recursos de desarrollo web asociados a AI.nnotation.'),
'.github':bi('Shared organisation-level development configuration for OEG on GitHub.','Configuración de desarrollo compartida de la organización OEG en GitHub.'),
'pausa-web':bi('Website development resources associated with PAUSA.','Recursos de desarrollo web asociados a PAUSA.'),
'spgf':bi('Development resources for SPGF in OEG’s public software catalogue.','Recursos de desarrollo de SPGF en el catálogo público de software OEG.'),
'cogito_thing_manager_module':bi('Thing-management components associated with the COGITO platform.','Componentes de gestión de cosas asociados a la plataforma COGITO.'),
'IPPCP-Ontology':bi('A semantic model for emissions data associated with the IPPCP project.','Un modelo semántico de datos de emisiones asociado al proyecto IPPCP.')
};
if(extra[name])return extra[name];
if(card.repoType==='ontology')return bi(`The ${name} ontology and its associated semantic definitions.`,`La ontología ${name} y sus definiciones semánticas asociadas.`);
return bi(`${name} is a public development resource in the OEG software catalogue. Explore its repository, documentation and development history.`,`${name} es un recurso de desarrollo público del catálogo de software de OEG. Explora su repositorio, documentación e historial de desarrollo.`);
}
const schemaPath='schemas/resource.schema.json',schema=read(schemaPath);
if(!schema.properties.type.enum.includes('website'))schema.properties.type.enum.push('website');
Object.assign(schema.properties,{
 catalogRepository:{type:'string',format:'uri'},catalogCommit:{type:'string',pattern:'^[a-f0-9]{40}$'},catalogUpdatedAt:{type:'string',format:'date'},catalogName:{type:'string'},
 programmingLanguages:{type:'array',items:{type:'string',minLength:1},uniqueItems:true},repositoryOwner:{type:'string',minLength:1},repositoryStars:{type:'integer',minimum:0},repositoryReleases:{type:'integer',minimum:0},repositoryUpdatedAt:{type:['string','null'],format:'date'},repositoryStatus:{type:['string','null']},keywords:{type:'array',items:{type:'string'},uniqueItems:true}
});
write(schemaPath,schema);
const existingFiles=readdirSync('content/resources').filter(f=>f.endsWith('.json'));
const existing=existingFiles.map(file=>({file:'content/resources/'+file,entity:read('content/resources/'+file)}));
const aliases={OOPS:'oops',Themis:'themis',astrea:'astrea','morph-rdb':'morph-rdb',helio:'helio'};
const allEntityIds=new Set();for(const dir of ['people/active','research','projects','publications'])for(const name of readdirSync('content/'+dir).filter(f=>f.endsWith('.json')))allEntityIds.add(read('content/'+dir+'/'+name).id);
const existingByRepo=new Map(existing.flatMap(x=>[x.entity.repositoryUrl,x.entity.url].filter(Boolean).map(url=>[normaliseUrl(url),x])));
const existingByName=new Map(existing.map(x=>[normaliseName(x.entity.title.en),x]));
const seenUrls=new Set(),merged=[],created=[],logoRequests=new Map();
const outputAssetDirectory='public/media/software-catalog';mkdirSync(outputAssetDirectory,{recursive:true});
function knownAreas(card,description){const text=(card.name+' '+description.en).toLowerCase();if(card.repoType==='ontology'||/ontology|ontolog|owl|shacl|competency|vocab|fair-by-design|webode/.test(text))return ['ontology-engineering'];if(/term|ner\b|language|lingu|text|annotat|corpus|corpora|summari|beto|chatgpt|brat|doccano/.test(text))return ['natural-language'];if(/research.object|ro-crate|rocrate|fairos|fair|codemeta|software.quality|rsfc|scientific.workflow/.test(text))return ['semantic-science'];if(/morph|mapping|r2rml|rml\b|yarrrml|geokettle|sensor|iot|wot-|knowledge.graph.generation|heterogeneous|helio|epw/.test(text))return ['data-integration'];if(/rdf|sparql|knowledge.graph|linked.data|dbpedia/.test(text))return ['semantic-web'];return []}
for(const card of cards){const repositoryUrl=safeUrl(card.id);if(!repositoryUrl||!/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(repositoryUrl)||!card.name)throw Error(`Invalid catalogue identity: ${card.id}`);const canonical=normaliseUrl(repositoryUrl);if(seenUrls.has(canonical))throw Error(`Duplicate catalogue URL: ${repositoryUrl}`);seenUrls.add(canonical);
const alias=aliases[card.name];const prior=existingByRepo.get(canonical)||(alias&&existing.find(x=>x.entity.id===alias))||existingByName.get(normaliseName(card.name));
let id=prior?.entity.id||slug(card.name);if(!id)id='software-catalog-entry';if(!prior&&allEntityIds.has(id))id='software-'+id;allEntityIds.add(id);
const file=prior?.file||`content/resources/${id}.json`;const $=load(card.html_card||'');$('script,style,noscript,iframe').remove();const description=summary(card);const e=prior?.entity||{schemaVersion:1,id,slug:id,title:bi(card.name,card.name),description,source:catalogRepository,researchAreaIds:[],personIds:[],projectIds:[],featured:false,type:card.repoType==='ontology'?'ontology':card.repoType==='web'?'website':'software',url:repositoryUrl,photo:null};
if(!prior||prior.entity.catalogRepository===catalogRepository)e.description=description;if(!e.researchAreaIds.length)e.researchAreaIds=knownAreas(card,description);
e.repositoryUrl=repositoryUrl;e.source=catalogRepository;e.catalogRepository=catalogRepository;e.catalogCommit=catalogCommit;e.catalogUpdatedAt=catalogUpdatedAt;e.catalogName=card.name;e.repositoryOwner=String(card.owner||new URL(repositoryUrl).pathname.split('/')[1]);e.programmingLanguages=Array.isArray(card.languages)?[...new Set(card.languages.filter(x=>typeof x==='string'&&x.trim()))]:[];e.repositoryStars=Math.max(0,Number(card.stargazersCount)||0);e.repositoryReleases=Math.max(0,Number(card.releases)||0);e.keywords=[...new Set([card.repoType,...e.programmingLanguages].filter(Boolean))];if(typeof card.licenseName==='string'&&card.licenseName.trim())e.license=card.licenseName.trim();
const updated=$('.recently-updated').attr('title')?.match(/(\d{2})-(\d{2})-(\d{4})/);e.repositoryUpdatedAt=updated?`${updated[3]}-${updated[2]}-${updated[1]}`:null;
const statusLink=$('a[href*="repostatus.org/#"]').first().attr('href');e.repositoryStatus=statusLink?.split('#')[1]||null;if(e.repositoryStatus==='active')e.status='active';else if(['unsupported','abandoned','inactive'].includes(e.repositoryStatus))e.status='archived';
const latest=$('[title]').map((_,el)=>$(el).attr('title')).get().find(x=>x?.startsWith('Last release:'))?.replace('Last release:','').trim();if(latest&&/^v?\d+(?:\.\d+){1,2}(?:[-+].*)?$/.test(latest))e.version=latest;
const readme=safeUrl($('img[alt="Readme"]').closest('a').attr('href'));const docs=safeUrl($('img[alt="Documentation"]').closest('.icon-wrapper').find('.modal-body a[href]').first().attr('href'));if(docs||readme)e.documentationUrl=docs||readme;
const download=safeUrl($('img[alt="Download"]').closest('a').attr('href'));if(download)e.downloadUrl=download;
const logo=$('.repo-logo').first().attr('src');if(logo&&!logo.includes('github-default')&&/^https?:/.test(logo)){const remote=safeUrl(logo);if(remote&&['raw.githubusercontent.com','github.com'].includes(new URL(remote).hostname)){const ext=path.extname(decodeURIComponent(new URL(remote).pathname)).toLowerCase();if(['.png','.jpg','.jpeg','.gif','.webp','.svg'].includes(ext)){const local=`/media/software-catalog/${slug(card.name)}${ext}`;logoRequests.set(remote,{local,resource:file});e.photo=local;}}}
write(file,e);(prior?merged:created).push({id,name:card.name,repositoryUrl});
}
// Download only genuine catalogue images; generic GitHub icons are intentionally not branded images.
const imageFailures=[];
for(const [url,{local,resource}] of logoRequests){try{if(!existsSync('public'+local)){const response=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error(`HTTP ${response.status}`);const bytes=new Uint8Array(await response.arrayBuffer());const type=response.headers.get('content-type')||'';if(!type.startsWith('image/')&&!url.endsWith('.svg'))throw Error(`Unexpected media type: ${type}`);if(local.endsWith('.svg')&&/<script|<foreignObject|\son[a-z]+\s*=/i.test(new TextDecoder().decode(bytes)))throw Error('SVG contains active content');writeFileSync('public'+local,bytes)}}catch(error){const e=read(resource);e.photo=null;write(resource,e);imageFailures.push({url,error:String(error)})}}
console.log(JSON.stringify({catalogueRecords:cards.length,created:created.length,merged:merged.length,totalResources:readdirSync('content/resources').filter(x=>x.endsWith('.json')).length,logos:logoRequests.size-imageFailures.length,imageFailures,commit:catalogCommit},null,2));
