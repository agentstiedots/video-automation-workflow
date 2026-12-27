import React from 'react';
import {Composition,registerRoot} from 'remotion';
import {ERP,IoT,Excel,Verdict} from './SourceScenes';
import {Pipeline,Trace} from './GraphScenes';
import {PipelineDepth} from './PipelineDepth';
import {PipelineCutaway,PipelineFront,PipelineFrontAligned,pipelineFrontFrames} from './PipelineCutaway';
import {PipelinePlan,planFrames} from './PipelinePlan';
import {PipelineJourney,journeyFrames} from './PipelineJourney';
import {ERPPlan,IoTPlan,ExcelPlan,VerdictPlan,TracePlan} from './RelatedPlan';
import {PipelineEdit,PipelineEditAligned,PipelineEditFollow,PipelineEditTail,editLength,followEditLength,ConceptRoute,ExcelLesson,PracticeHandoff,ProcessHandoff,ERPReadScene,IoTReadScene,SourceERP,SourceIoT,SourceExcel,SourceOverviewV7,SourceOverviewJoined} from './PipelineEdit';
import {PipelineEnding,PipelineEndingV7,PipelineEndingPaced,PipelineOpening,PipelineNumbersOpening,PipelineSourcesOpening,pipelineEndingFrames,pipelineOpeningFrames,pipelineSourcesOpeningFrames} from './PipelineEnding';
import narrationTiming from './narration-v7-timing.json';
import readingTiming from './reading-pause-timing.json';
import joinedTiming from './joined-opening-timing.json';
import './styles.css';

const previews=[
  {id:'ERP',component:ERP,durationInFrames:132},
  {id:'IoT',component:IoT,durationInFrames:180},
  {id:'Excel',component:Excel,durationInFrames:144},
  {id:'Verdict',component:Verdict,durationInFrames:144},
  {id:'Pipeline',component:Pipeline,durationInFrames:180},
  {id:'PipelineDepth',component:PipelineDepth,durationInFrames:264},
  {id:'PipelineCutaway',component:PipelineCutaway,durationInFrames:306},
  {id:'PipelineFront',component:PipelineFront,durationInFrames:pipelineFrontFrames},
  {id:'PipelineFrontAligned',component:PipelineFrontAligned,durationInFrames:pipelineFrontFrames},
  {id:'PipelinePlan',component:PipelinePlan,durationInFrames:planFrames},
  {id:'PipelineJourney',component:PipelineJourney,durationInFrames:journeyFrames},
  {id:'PipelineEdit',component:PipelineEdit,durationInFrames:editLength},
  {id:'PipelineEditAligned',component:PipelineEditAligned,durationInFrames:editLength},
  {id:'PipelineEditFollow',component:PipelineEditFollow,durationInFrames:followEditLength},
  {id:'PipelineEditTail',component:PipelineEditTail,durationInFrames:followEditLength},
  {id:'ProcessHandoff',component:ProcessHandoff,durationInFrames:98},
  {id:'ConceptRoute',component:ConceptRoute,durationInFrames:98},
  {id:'ExcelLesson',component:ExcelLesson,durationInFrames:681},
  {id:'PracticeHandoff',component:PracticeHandoff,durationInFrames:98},
  {id:'PipelineEnding',component:PipelineEnding,durationInFrames:pipelineEndingFrames},
  {id:'SourceOverviewV7',component:SourceOverviewV7,durationInFrames:narrationTiming.intro.frames},
  {id:'PipelineEndingV7',component:PipelineEndingV7,durationInFrames:narrationTiming.ending.frames},
  {id:'PipelineEndingPaced',component:PipelineEndingPaced,durationInFrames:readingTiming.ending.frames},
  {id:'PipelineOpening',component:PipelineOpening,durationInFrames:pipelineOpeningFrames},
  {id:'PipelineNumbersOpening',component:PipelineNumbersOpening,durationInFrames:pipelineOpeningFrames},
  {id:'PipelineSourcesOpening',component:PipelineSourcesOpening,durationInFrames:pipelineSourcesOpeningFrames},
  {id:'SourceOverviewJoined',component:SourceOverviewJoined,durationInFrames:joinedTiming.intro.frames},
  {id:'ERPReadScene',component:ERPReadScene,durationInFrames:179},
  {id:'IoTReadScene',component:IoTReadScene,durationInFrames:167},
  {id:'SourceERP',component:SourceERP,durationInFrames:104},
  {id:'SourceIoT',component:SourceIoT,durationInFrames:104},
  {id:'SourceExcel',component:SourceExcel,durationInFrames:104},
  {id:'Trace',component:Trace,durationInFrames:192},
  {id:'ERPPlan',component:ERPPlan,durationInFrames:132},
  {id:'IoTPlan',component:IoTPlan,durationInFrames:180},
  {id:'ExcelPlan',component:ExcelPlan,durationInFrames:144},
  {id:'VerdictPlan',component:VerdictPlan,durationInFrames:144},
  {id:'TracePlan',component:TracePlan,durationInFrames:192},
];
registerRoot(()=><>{previews.map(preview=><Composition key={preview.id} {...preview} width={1920} height={1080} fps={24} defaultProps={{transparent:false}}/>)}</>);
