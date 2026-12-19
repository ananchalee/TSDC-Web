import { Component, OnInit ,ElementRef, ViewChild} from '@angular/core';
import { DataService } from '../../services/index';
import { Subscription,Subject, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import Swal from 'sweetalert2';
import { DataTableDirective } from 'angular-datatables';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-outbound-scantracking',
  templateUrl: './outbound-scantracking.component.html',
  styleUrls: ['./outbound-scantracking.component.scss']
})
export class OutboundScantrackingComponent implements OnInit {
  @ViewChild('inputTrack') inputTrack!: ElementRef;
  @ViewChild('inputPallet') inputPallet!: ElementRef;
  @ViewChild('inputPin') inputPin!: ElementRef;

  @ViewChild(DataTableDirective, { static: false })
  dtElement!: DataTableDirective;

  dtOptions_outbound: DataTables.Settings = {};
  dtTrigger_outbound: Subject<any> = new Subject<any>();

  busy!: Subscription;
  pageactive: any;
  user: any;
  interval: any;
  isLoading = false;
  user_pincode: any = {};

  showdataPage = false;
  itemdesc = false;
  updatePage = false;
  scanlocatPage = true;
  showtable = true;

  CUST_NAME = {};
  input: any = {};
  res_datas: any = [];
  data: any = [];
  Showdata: any = [];
  sumQTY: any;
  qtynum: any;
  sumPRICE: any;
  item_id: any = {};

  transport: any = {};
  transportNames: string[] = [];
  selectedTransport: string | null = null;

  checkscan: any = [];
  
  public pagePrint = true;
  public pagePrintTrack = true;
  public scanTrackPage = false;
  public scanBoxPage = true;

  public box: any = {}
  public CheckTrack: any

  tracking_page = false;

  activeTab = 'scan';
  report_list: any[] = [];
  report_input: any = {};
  report_isLoading = false;
  report_allChecked = false;

  constructor(
    private dataService: DataService,
    private router: Router,
    private route: ActivatedRoute,
  ) { }

  ngOnInit(): void {
    const d = this.route.snapshot.data;
    var page = Array();
    let array = {
      pagename: 'Outbound-Sacn-Tracking',
      active: 'Outbound',
      menubar: d['menubar'],
      version: d['version'],
      lastupdate: d['lastupdate'],
    }
    page.push(array)
    this.pageactive = page;

    this.dtOptions_outbound = {
      pagingType: 'full_numbers',
      pageLength: 30,
      lengthMenu: [5, 10, 20,30],
      processing: true,

    };
    this.data.percentage = 0;

    this.LOAD_USERTABLECHECK();
    this.Get_TRANSPORTATION_NAME();
    this.getserverdate();
  }

  ngAfterViewInit(): void {
    this.dtTrigger_outbound.next();
  }

  ngOnDestroy(): void {
    this.dtTrigger_outbound.unsubscribe();
  }

  LOAD_USERTABLECHECK() {

    const user = JSON.parse(localStorage.getItem('currentUser') || '');
    this.input.USER_CHECK = user.WORKER_ID;
    this.input.TABLE_CHECK = this.input.USER_CHECK
    this.busy = this.dataService.LOAD_USERTABLECHECK(this.input).subscribe(res => {
      this.user = res

      if (this.user.status === 'error') {
        console.log(res);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          text: 'LOAD_USERTABLECHECK',
          showConfirmButton: false,
          timer: 2500
        })
      } else if (this.user.status === 'success') {
        this.input.USER_NAME = this.user.data[0].USER_NAME
        this.input.WORKER_NAME = this.user.data[0].WORKER_NAME
        this.input.WORKER_SURNAME = this.user.data[0].WORKER_SURNAME
        this.input.WORKER_COMPANY = this.user.data[0].WORKER_COMPANY
        this.input.TABLE_CHECK = this.user.data[0].TABLE_CHECK
        this.input.PIN_CODE = this.user.data[0].PIN_CODE

        //this.Get_TRANSPORTATION_NAME();
        //console.log(this.input);
        setTimeout(() => { this.inputPallet.nativeElement.focus(); }, 1000);
      }else{
        setTimeout(() => { this.inputPin.nativeElement.focus(); }, 1000);
      }

    })
  }

  Get_TRANSPORTATION_NAME(){
    var resp = false;
    this.dataService.Get_TRANSPORTATION_NAME().subscribe((res: any) => {
      if (res && res.status === 'error') {
        console.log(res)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด ในการ Get_TRANSPORTATION_NAME !',
          text: 'Get_TRANSPORTATION_NAME',
          showConfirmButton: false,
          timer: 2500
        });
      }else if (res && res.status === 'NULL') {
        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล TRANSPORTATION_NAME  !',
          text: 'Get_TRANSPORTATION_NAME',
          showConfirmButton: false,
          timer: 2500
        });
      }else{
        this.transport = res;
        this.buildTransportNames();
        resp = true;
      }
    })

    return resp;
  }

  // สร้างรายชื่อขนส่งแบบไม่ซ้ำ (case-insensitive) สำหรับให้ผู้ใช้คลิกเลือก
  buildTransportNames() {
    const seen = new Set<string>();
    const names: string[] = [];
    const list = (this.transport && this.transport.data) ? this.transport.data : [];
    for (const t of list) {
      const name = (t.TRANSPORT_NAME || '').trim();
      if (!name) { continue; }
      const key = name.toUpperCase();
      if (seen.has(key)) { continue; }
      seen.add(key);
      names.push(name);
    }
    names.sort((a, b) => a.localeCompare(b));
    this.transportNames = names;
  }

  // ผู้ใช้คลิกเลือกขนส่งก่อนสแกน แล้วโฟกัสไปช่อง Pallet
  selectTransport(name: string) {
    // 1 Pallet = 1 ขนส่ง: ถ้า Pallet ปัจจุบันมีรายการอยู่แล้ว ห้ามเปลี่ยนขนส่ง (กันปนกัน)
    if (this.selectedTransport && name !== this.selectedTransport
        && this.showdataPage && this.data && this.data.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Pallet นี้มีรายการอยู่แล้ว',
        html: 'Pallet <b>' + this.input.Pallet_NO + '</b> มี ' + this.data.length + ' รายการ (' + this.selectedTransport + ')<br>' +
              'ถ้าต้องการเปลี่ยนขนส่ง กรุณาใช้ <b>Pallet ใหม่</b> หรือ <b>ลบรายการใน Pallet นี้ออกก่อน</b> เพื่อไม่ให้ขนส่งปนกัน',
        showConfirmButton: true
      });
      this.playAudioError();
      return;
    }
    this.selectedTransport = name;
    setTimeout(() => { this.inputPallet?.nativeElement.focus(); }, 200);
  }

  // Function to get the transport name based on the input string
  // ใช้ longest-prefix match: เลือก code ที่ยาว/เจาะจงที่สุด (แก้ปัญหา TH2/TH7 ถูกจับเป็น TH)
  getTransportName(input: string) {
    if (!this.transport || this.transport.data == null) {
      this.Get_TRANSPORTATION_NAME();
      Swal.fire({
        icon: 'warning',
        title: 'Load Master Unsuccress!',
        text: 'กรุณากดโหลด master ',
        showConfirmButton: false,
        timer: 2500
      });
      return null;
    }

    const code = (input || '').toUpperCase();
    let best: any = null;

    for (const t of this.transport.data) {
      const transportCode = (t.TRANSPORT_CODE || '').toUpperCase();
      const prefix = code.substring(0, t.TRANSPORT_LEN);
      // prefix ต้องตรงกับ code และความยาวเท่ากับ code จริง (กันข้อมูล LEN เพี้ยน เช่น BFO/TIGER LEN=10)
      if (prefix === transportCode && prefix.length === transportCode.length) {
        if (best == null || t.TRANSPORT_LEN > best.TRANSPORT_LEN) {
          best = t;
        }
      }
    }

    return best ? best.TRANSPORT_NAME : null;
  }

  tablecheck_user() {
    /*  const user = JSON.parse(localStorage.getItem('currentUser') || '');
     this.input.USER_CHECK = user.WORKER_ID;
     this.input.TABLE_CHECK = this.input.USER_CHECK */

    this.dataService.insert_user_tablecheck(this.input).subscribe(res => {
      ////console.log(res);
      this.user = res
      if (this.user.status === 'error') {
        console.log(res)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          text: 'tablecheck_user',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (this.user.status === 'success') {
        this.input.USER_NAME = this.user.data[0].USER_NAME
        this.input.WORKER_NAME = this.user.data[0].WORKER_NAME
        this.input.WORKER_SURNAME = this.user.data[0].WORKER_SURNAME
        this.input.WORKER_COMPANY = this.user.data[0].WORKER_COMPANY
        this.input.PIN_CODE = this.user.data[0].PIN_CODE
        ////console.log( this.input);
        //setTimeout(() => { this.inputPallet.nativeElement.focus(); }, 1000);
      }

    })
  }

  getserverdate(){

    this.dataService.getServerDate().subscribe(resp => {
      if (resp && resp.date) {
        const currentDate = new Date(resp.date);
        this.input.currentDateString = currentDate.toISOString().split('T')[0];
        this.input.currentDateString_status = "server"
        this.report_input.report_date = this.input.currentDateString;
      }else{
        const currentDate = new Date();
        this.input.currentDateString = currentDate.toISOString().split('T')[0];
        this.input.currentDateString_status = "client"
        this.report_input.report_date = this.input.currentDateString;
      }
    });
  }

  switchTab(tab: string) {
    this.activeTab = tab;
  }

  // key ที่ใช้กันซ้ำ/อ้างอิงรายการในลิสต์
  reportKey(item: any): string {
    return (item?.PALLET_NO ?? '') + '|' + (item?.BILL_NO ?? '');
  }

  loadReport() {
    if (!this.report_input.Pallet_NO && !this.report_input.Tracking_No) {
      Swal.fire({
        icon: 'warning', title: 'กรุณาระบุ Pallet หรือ Tracking'
        , showConfirmButton: false, timer: 2000
      });
      this.playAudioError();
      return;
    }
    this.report_isLoading = true;
    this.dataService.report_pallet_outbound(this.report_input).subscribe(res => {
      const data: any = res;
      this.report_isLoading = false;
      // ได้ response แล้ว -> เคลียช่อง Tracking เพื่อพร้อมสแกนรายการถัดไป
      this.report_input.Tracking_No = '';
      if (data.status === 'error') {
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', showConfirmButton: false, timer: 2500 });
        this.playAudioError();
      } else if (data.status === 'null' || !data.data || data.data.length === 0) {
        // ไม่พบ -> แจ้งเตือน แต่ไม่ล้างรายการอื่น ๆ ที่สะสมไว้
        Swal.fire({ icon: 'warning', title: 'ไม่พบข้อมูล', showConfirmButton: false, timer: 2000 });
        this.playAudioError();
      } else {
        // สะสมรายการที่ค้นหาได้ (กันซ้ำด้วย key = Pallet|Tracking)
        let added = 0;
        let dup = 0;
        for (const row of data.data) {
          const exists = this.report_list.some(x => this.reportKey(x) === this.reportKey(row));
          if (exists) { dup++; continue; }
          row._checked = false;
          this.report_list.unshift(row);
          added++;
        }
        this.syncReportAllChecked();

        if (added === 0 && dup > 0) {
          Swal.fire({ icon: 'info', title: 'รายการนี้อยู่ในลิสต์แล้ว', showConfirmButton: false, timer: 1800 });
          this.playAudioError();
        } else {
          this.playAudioOK();
        }
      }
    });
  }

  // จำนวนรายการที่เลือกไว้
  get reportSelectedCount(): number {
    return this.report_list.filter(i => i._checked).length;
  }

  // จำนวนรายการที่ลบได้ (ขนส่งยังไม่เซ็นรับ)
  get reportDeletableCount(): number {
    return this.report_list.filter(i => i.STATUS_DELIVERY !== 'S').length;
  }

  // ติ๊กทั้งหมด / ยกเลิกติ๊กทั้งหมด (เฉพาะรายการที่ลบได้)
  toggleAllReport() {
    this.report_list.forEach(i => {
      if (i.STATUS_DELIVERY !== 'S') { i._checked = this.report_allChecked; }
    });
  }

  // ปรับสถานะ check all ให้ตรงกับรายการปัจจุบัน
  syncReportAllChecked() {
    const deletable = this.report_list.filter(i => i.STATUS_DELIVERY !== 'S');
    this.report_allChecked = deletable.length > 0 && deletable.every(i => i._checked);
  }

  // ปุ่มเคลียรายการที่ค้นหาออกทั้งหมด
  clearReportList() {
    if (this.report_list.length === 0) { return; }
    Swal.fire({
      title: 'ล้างรายการที่ค้นหาทั้งหมด?',
      html: 'มีทั้งหมด ' + this.report_list.length + ' รายการ',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#6c757d',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ล้างรายการ',
      cancelButtonText: 'ยกเลิก'
    }).then(result => {
      if (result.value) {
        this.report_list = [];
        this.report_allChecked = false;
      }
    });
  }

  // ลบรายการที่ติ๊กไว้พร้อมกันในครั้งเดียว
  deleteSelectedReport() {
    const selected = this.report_list.filter(i => i._checked && i.STATUS_DELIVERY !== 'S');
    if (selected.length === 0) {
      Swal.fire({ icon: 'warning', title: 'กรุณาเลือกรายการที่จะลบ', showConfirmButton: false, timer: 1800 });
      return;
    }

    const listHtml = selected
      .slice(0, 10)
      .map(i => i.BILL_NO + ' (Pallet ' + i.PALLET_NO + ')')
      .join('<br>') + (selected.length > 10 ? '<br>...' : '');

    Swal.fire({
      title: 'ยืนยันลบ ' + selected.length + ' รายการ?',
      html: 'รายการที่จะลบ:<br>' + listHtml,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'ลบ ' + selected.length + ' รายการ',
      cancelButtonText: 'ยกเลิก'
    }).then(result => {
      if (!result.value) { return; }

      this.report_isLoading = true;
      const calls = selected.map(item =>
        this.dataService.delete_report_pallet_outbound({
          Pallet_NO: item.PALLET_NO,
          BILL_NO: item.BILL_NO,
          report_date: item.scandate
        }).pipe(catchError(() => of({ status: 'error' })))
      );

      forkJoin(calls).subscribe((results: any[]) => {
        this.report_isLoading = false;
        let success = 0;
        let fail = 0;
        const deletedKeys = new Set<string>();

        results.forEach((r: any, idx: number) => {
          if (r && r.status !== 'error') {
            success++;
            deletedKeys.add(this.reportKey(selected[idx]));
          } else {
            fail++;
          }
        });

        // เอารายการที่ลบสำเร็จออกจากลิสต์
        this.report_list = this.report_list.filter(i => !deletedKeys.has(this.reportKey(i)));
        this.syncReportAllChecked();

        if (fail === 0) {
          Swal.fire({ icon: 'success', title: 'ลบสำเร็จ ' + success + ' รายการ', showConfirmButton: false, timer: 1800 });
        } else {
          Swal.fire({
            icon: 'warning',
            title: 'ลบเสร็จสิ้น',
            html: 'สำเร็จ ' + success + ' รายการ<br>ไม่สำเร็จ ' + fail + ' รายการ',
            showConfirmButton: true
          });
        }
      });
    });
  }

  deleteReportItem(item: any) {
    Swal.fire({
      title: 'ต้องการลบ ' + item.BILL_NO + ' ใช่หรือไม่?',
      html: 'Pallet: ' + item.PALLET_NO + ' | วันที่: ' + item.scandate,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก'
    }).then(result => {
      if (result.value) {
        const payload = {
          Pallet_NO: item.PALLET_NO,
          BILL_NO: item.BILL_NO,
          report_date: item.scandate
        };
        this.dataService.delete_report_pallet_outbound(payload).subscribe(res => {
          const data: any = res;
          if (data.status === 'error') {
            Swal.fire({ icon: 'error', title: 'ลบไม่สำเร็จ', showConfirmButton: false, timer: 2500 });
          } else {
            // ลบสำเร็จ -> เอาออกจากลิสต์ที่สะสมไว้โดยตรง (ไม่ค้นหาใหม่)
            this.report_list = this.report_list.filter(i => this.reportKey(i) !== this.reportKey(item));
            this.syncReportAllChecked();
            Swal.fire({ icon: 'success', title: 'ลบสำเร็จ', showConfirmButton: false, timer: 1500 });
          }
        });
      }
    });
  }

  exportToExcel() {
    const headers = ['ลำดับ', 'Pallet', 'Tracking', 'Order', 'ขนส่ง', 'เวลาที่ Scan', 'User', 'Delivery No', 'Driver', 'สถานะ'];
    const rows = this.report_list.map(item => [
      item.ID,
      `="${item.PALLET_NO}"`,
      item.BILL_NO,
      item.ORDER_NO,
      item.SHIP_PROVIDER_OOD,
      item.scandate,
      item.PIN_ID,
      item.DELIVERY_NO || '',
      item.DRIVER_NAME || '',
      item.STATUS_DELIVERY === 'S' ? 'ขนส่งเซ็นรับแล้ว' : 'ขนส่งยังไม่รับ'
    ]);
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell == null ? '' : cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_pallet_${this.report_input.Pallet_NO}_${this.report_input.report_date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  model_1(){
    this.tracking_page = false;
    this.input.TRACK_CODE = '';
  }
    
  model_2(){
    this.tracking_page = true;
    this.input.TRACK_CODE = '';
  }
    

  interface(){
    
    this.isLoading = true;
    this.busy =  this.dataService.check_Pallet_confirm_outbound11(this.input).subscribe(res => {
      this.res_datas = res;
      if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
          showConfirmButton: false,
          timer: 2500
        });
        this.playAudioError();
        
      this.isLoading = false;
      } 
      else if (this.res_datas.status === 'success'){
        Swal.fire({
          icon: 'warning',
          title: 'เลขที่ Pallet'+this.input.Pallet_NO + 'เซ็นรับสินค้าแล้ว',
          html:'โดยคุณ :'+this.res_datas.data[0].driver_name + ' ทะเบียน :'+this.res_datas.data[0].driver_car,
          showConfirmButton: false,
          timer: 2500
        });
        this.playAudioError();
        this.isLoading = false;
      }else{
        var track = "";
        console.log(this.data.length);
        for (var i = 0; i < this.data.length; i++) {
          track += "'" + this.data[i].BILL_NO + "',";
        }
        track = track.slice(0, -1);
        
        var condition = 'and BILL_NO in(' + track + ')';
        this.input.condition = this.data.length > 0 ? condition : "";
        
        this.dataService.interface_Tracking_confirm_outbound(this.input).subscribe(res => {
        this.res_datas = res;
        this.isLoading = false;
        if (this.res_datas.status === 'error') {
          Swal.fire({
            icon: 'error',
            title: 'โอนย้ายข้อมูลไม่สำเร็จ ',
            showConfirmButton: false,
            timer: 2500
          });
        }else{
          Swal.fire({
            icon: 'success',
            title: 'โอนย้ายข้อมูลสำเร็จ ',
            showConfirmButton: false,
            timer: 2000
          });
        }
        });
      }
    });
  }

  check_Pallet(){
    if (!this.input.Pallet_NO || this.input.Pallet_NO == ' '){
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาใส่เลขพาเลท!',
        showConfirmButton: false,
        timer: 2000
      });
      this.input.Pallet_NO = '';
      setTimeout(() => { this.inputPallet.nativeElement.focus(); }, 1000);
    }else{

      this.busy =  this.dataService.check_Pallet_confirm_outbound11(this.input).subscribe(res => {
        this.res_datas = res;
        if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
          Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
            showConfirmButton: false,
            timer: 2500
          });
          this.playAudioError();
        } 
        else if (this.res_datas.status === 'success'){
          Swal.fire({
            icon: 'warning',
            title: 'เลขที่ Pallet'+this.input.Pallet_NO + 'เซ็นรับสินค้าแล้ว',
            html:'โดยคุณ :'+this.res_datas.data[0].driver_name + ' ทะเบียน :'+this.res_datas.data[0].driver_car,
            showConfirmButton: false,
            timer: 2500
          });
          this.playAudioError();
        }else{

          this.busy =  this.dataService.check_Pallet_confirm_outbound(this.input).subscribe(res => {
          this.res_datas = res;
          if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
              showConfirmButton: false,
              timer: 2500
            });
            this.playAudioError();
          } 
          else if (this.res_datas.status === 'NULL'){
            this.inputTrack.nativeElement.focus();
            this.showdataPage = false;
          }else{
            this.showdataPage = true;
            this.data = this.res_datas.data
            this.input.LastTrack = this.data[0].BILL_NO
            this.input.count_qty = this.data[0].count_qty
            this.inputTrack.nativeElement.focus();
    
            if (this.dtElement.dtInstance) {
              this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
                dtInstance.destroy();
                this.dtTrigger_outbound.next();
              });
            } else {
              this.dtTrigger_outbound.next();
            }
      
          }
          })

        }
        })


    } 
  }

  check_Tracking(){ 
    if (!this.input.Pallet_NO || this.input.Pallet_NO == ' '){
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาใส่เลขพาเลท!',
        showConfirmButton: false,
        timer: 2000
      });
      this.input.Pallet_NO = '';
      setTimeout(() => { this.inputPallet.nativeElement.focus(); }, 1000);
    }else{
      //console.log(this.data)
      // if(this.data.length == 0){
      //   this.dataService.check_Pallet_confirm_outbound(this.input).subscribe(res => {
      //   this.res_datas = res;
      //   if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
      //     console.log(res);
      //     Swal.fire({
      //       icon: 'error',
      //       title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
      //       showConfirmButton: false,
      //       timer: 2500
      //     });
      //     this.playAudioError();
      //     return;
      //   } 
      //   })
      // }else{}
      var transport_name =  this.getTransportName(this.input.TRACK_CODE)

      if(transport_name != null){
        // ตรวจสอบว่าขนส่งของ Track ตรงกับที่เลือกไว้หรือไม่ (prefix ต้องตรงกับขนส่งที่เลือก)
        if (this.selectedTransport && transport_name.toString().trim().toUpperCase() !== this.selectedTransport.trim().toUpperCase()) {
          Swal.fire({
            icon: 'warning',
            title: 'ขนส่งไม่ตรงกับที่เลือก',
            html: 'เลือกไว้: <b>' + this.selectedTransport + '</b><br>Track นี้เป็น: <b>' + transport_name + '</b><br>' + this.input.TRACK_CODE,
            showConfirmButton: true
          });
          this.playAudioError();
          this.input.TRACK_CODE = '';
          return;
        }
        this.input.SHIP_PROVIDER_OOD = transport_name
        this.input.PIN_ID = this.input.USER_NAME
        this.input.INTERNAL_ID = this.input.PIN_CODE

        this.dataService.check_Tracking_Order_Cancel(this.input).subscribe(res=>{
          this.res_datas = res;
          if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
            console.log(res);
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_OUTBOUND_ORDER_CANCEL',
              showConfirmButton: false,
              timer: 2500
            });
            this.playAudioError();
            this.input.TRACK_CODE = ''
          }else if(this.res_datas.status === 'success'){
            if(this.res_datas.data[0].STATUS == "CANCEL"){
              Swal.fire({
                icon: 'warning',
                title: 'Order Cancel',
                html:'Order' + this.res_datas.data[0].ORDER_NO + '/'+this.res_datas.data[0].COMPANY +'/'+this.res_datas.data[0].CHANNEL+'/'+this.res_datas.data[0].SELLER_NO,
                showConfirmButton: false,
                timer: 3000
              });
              this.playAudioError();
              this.input.TRACK_CODE = ''
            }else if(this.res_datas.data[0].STATUS == "REPACK"){
              Swal.fire({
                icon: 'warning',
                title: 'Order RePack',
                html:'Order' + this.res_datas.data[0].ORDER_NO + '/'+this.res_datas.data[0].COMPANY +'/'+this.res_datas.data[0].CHANNEL+'/'+this.res_datas.data[0].SELLER_NO,
                showConfirmButton: false,
                timer: 3000
              });
              this.playAudioError();
              this.input.TRACK_CODE = ''
            }
            
          }else{
            this.dataService.check_Tracking_confirm_outbound(this.input).subscribe(res=>{
              this.res_datas = res;
              if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
                console.log(res);
                Swal.fire({
                  icon: 'error',
                  title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
                  showConfirmButton: false,
                  timer: 2500
                });
                this.playAudioError();
                this.input.TRACK_CODE = ''
              }else if (this.res_datas.status === 'warning_PO') {
                Swal.fire({
                  icon: 'warning',
                  title: 'Tracking'+ this.input.TRACK_CODE + ' ตรงกับเลข PO',
                  showConfirmButton: false,
                  timer: 3000
                });
                this.playAudioError();
                this.input.TRACK_CODE = '';
                
              }else if (this.res_datas.status === 'null') {

                this.dataService.insertTracking_confirmOutbound(this.input).subscribe(res=>{
                  this.res_datas = res;
                  if (this.res_datas.status === 'error1'||this.res_datas.status === 'error') {
                    Swal.fire({
                      icon: 'error',
                      title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
                      showConfirmButton: false,
                      timer: 2500
                    });
                    this.playAudioError();
                    this.input.TRACK_CODE = ''
                  } else if (this.res_datas.status === 'null') {
                    Swal.fire({
                      icon: 'warning',
                      title: 'insert Tracking ไม่เข้า'+ this.input.TRACK_CODE,
                      showConfirmButton: false,
                      timer: 2500
                    });
                    this.playAudioError();
                    this.input.TRACK_CODE = ''
                    
                  }else if (this.res_datas.status === 'success') {
                    
                    this.input.TRACK_CODE = ''
                    this.data = this.res_datas.data
                    this.showdataPage = true;
      
                    if (this.dtElement.dtInstance) {
                      this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
                        dtInstance.destroy();
                        this.dtTrigger_outbound.next();
                      });
                    } else {
                      this.dtTrigger_outbound.next();
                    }
      
                    this.input.LastTrack = this.data[0].BILL_NO
                    this.input.count_qty = this.data[0].count_qty
                    
                    this.playAudioOK();
                    setTimeout(() => { this.inputTrack.nativeElement.focus(); }, 1000);
                  }
          
                })
          
              }else if (this.res_datas.data[0].STATUS_DELIVERY === 'S' ) {
                Swal.fire({
                  icon: 'warning',
                  title: 'เลขที่ Tracking '+ this.input.TRACK_CODE ,
                  html: 'ขนส่งรับสินค้าแล้ว' +  this.res_datas.data[0].delivery_no ,
                  showConfirmButton: true,
                  timer: 5000
                });
                this.input.TRACK_CODE = ''
                this.playAudioError();
              }else if (this.res_datas.status === 'warning_Track' ) { 
                //#region warning 
              //   Swal.fire({
              //     icon: 'warning',
              //     title:'ต้องการส่งสินค้าอีกครั้ง ? ' ,
              //     html: 'Tracking '+ this.input.TRACK_CODE  +'แสกนรับสินค้าพาเลท' +this.res_datas.data[0].PALLET_NO + ' '+ 'วันที่'  +  this.res_datas.data[0].scandate,
              //     showCancelButton: true,
              //     confirmButtonColor: '#3085d6',
              //     cancelButtonColor: '#d33',
              //   confirmButtonText: 'ยืนยัน',
              //   cancelButtonText: 'ยกเลิก'
              // }).then((result) => {
              //   if (result.value) {
              //     this.dataService.DeleteAndBackup_Track_Outbound(this.input).subscribe(res=>{
              //       this.res_datas = res;
              //       if (this.res_datas.status === 'error') {
              //         console.log(res)
              //         Swal.fire({
              //           icon: 'error',
              //           title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
              //           showConfirmButton: false,
              //           timer: 2500
              //         });
              //         this.playAudioError();
              //         this.input.TRACK_CODE = ''
              //       } else if (this.res_datas.status === 'success') {
      
              //         this.dataService.insertTracking_confirmOutbound(this.input).subscribe(res=>{
              //           this.res_datas = res;
              //           if (this.res_datas.status === 'error1'||this.res_datas.status === 'error') {
              //             console.log(res)
              //             Swal.fire({
              //               icon: 'error',
              //               title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
              //               showConfirmButton: false,
              //               timer: 2500
              //             });
              //             this.playAudioError();
              //             this.input.TRACK_CODE = ''
              //           } else if (this.res_datas.status === 'null') {
              //             Swal.fire({
              //               icon: 'warning',
              //               title: 'insert Tracking ไม่เข้า'+ this.input.TRACK_CODE,
              //               showConfirmButton: false,
              //               timer: 2500
              //             });
              //             this.playAudioError();
              //             this.input.TRACK_CODE = ''
                          
              //           }else if (this.res_datas.status === 'success') {
              //             this.input.TRACK_CODE = ''
              //             this.data = this.res_datas.data
              //             this.showdataPage = true;
              //             this.input.LastTrack = this.data[0].BILL_NO
              //             this.input.count_qty = this.data[0].count_qty
                          
              //             if (this.dtElement.dtInstance) {
              //               this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
              //                 dtInstance.destroy();
              //                 this.dtTrigger_outbound.next();
              //               });
              //             } else {
              //               this.dtTrigger_outbound.next();
              //             }
                          
              //             this.playAudioOK();
              //             setTimeout(() => { this.inputTrack.nativeElement.focus(); }, 1000);
              //           }
                
              //         })
              //       }
            
              //     })
              //   }
              // });
              //#endregion
              Swal.fire({
                icon: 'warning',
                title: 'เลขที่ Tracking '+ this.input.TRACK_CODE ,
                html: 'แสกนรับสินค้าพาเลท' +this.res_datas.data[0].PALLET_NO + ' '+ 'วันที่'  +  this.res_datas.data[0].scandate,
                showConfirmButton: true,
                timer: 5000
              });
              this.input.TRACK_CODE = ''  
              this.playAudioError();
              }
              });
          }

        });
      }else if (transport_name == null){
        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบรายชื่อขนส่ง' ,
          html: 'เลขที่ Tracking '+ this.input.TRACK_CODE ,
          showConfirmButton: true,
          timer: 5000
        });
        this.input.TRACK_CODE = ''
        this.playAudioError();
      }
    }
  }

  check_Tracking2(){ 
    if (!this.input.Pallet_NO || this.input.Pallet_NO == ' '){
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาใส่เลขพาเลท!',
        showConfirmButton: false,
        timer: 2000
      });
      this.input.Pallet_NO = '';
      this.inputPallet.nativeElement.focus();
    }else{
  
      var transport_name =  this.getTransportName(this.input.TRACK_CODE)

      if(transport_name != null){
        // ตรวจสอบว่าขนส่งของ Track ตรงกับที่เลือกไว้หรือไม่ (prefix ต้องตรงกับขนส่งที่เลือก)
        if (this.selectedTransport && transport_name.toString().trim().toUpperCase() !== this.selectedTransport.trim().toUpperCase()) {
          Swal.fire({
            icon: 'warning',
            title: 'ขนส่งไม่ตรงกับที่เลือก',
            html: 'เลือกไว้: <b>' + this.selectedTransport + '</b><br>Track นี้เป็น: <b>' + transport_name + '</b><br>' + this.input.TRACK_CODE,
            showConfirmButton: true
          });
          this.playAudioError();
          this.input.TRACK_CODE = '';
          return;
        }
        this.input.SHIP_PROVIDER_OOD = transport_name
        this.input.PIN_ID = this.input.USER_NAME
        this.input.INTERNAL_ID = this.input.PIN_CODE
        this.dataService.check_Tracking_Order_Cancel(this.input).subscribe(res=>{
          this.res_datas = res;
          if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
            console.log(res);
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_OUTBOUND_ORDER_CANCEL',
              showConfirmButton: false,
              timer: 2500
            });
            this.playAudioError();
            this.input.TRACK_CODE = ''
          }else if(this.res_datas.status === 'success'){
            if(this.res_datas.data[0].STATUS == "CANCEL"){
              Swal.fire({
                icon: 'warning',
                title: 'Order Cancel',
                html:'Order' + this.res_datas.data[0].ORDER_NO + '/'+this.res_datas.data[0].COMPANY +'/'+this.res_datas.data[0].CHANNEL+'/'+this.res_datas.data[0].SELLER_NO,
                showConfirmButton: false,
                timer: 3000
              });
              this.playAudioError();
              this.input.TRACK_CODE = ''
            }else if(this.res_datas.data[0].STATUS == "REPACK"){
              Swal.fire({
                icon: 'warning',
                title: 'Order RePack',
                html:'Order' + this.res_datas.data[0].ORDER_NO + '/'+this.res_datas.data[0].COMPANY +'/'+this.res_datas.data[0].CHANNEL+'/'+this.res_datas.data[0].SELLER_NO,
                showConfirmButton: false,
                timer: 3000
              });
              this.playAudioError();
              this.input.TRACK_CODE = ''
            }
            
          }else{
            this.dataService.check_Tracking_confirm_outbound(this.input).subscribe(res=>{
            this.res_datas = res;
            if (this.res_datas.status === 'error'||this.res_datas.status === 'error2') {
              Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
                showConfirmButton: false,
                timer: 2500
              });
              this.playAudioError();
              this.input.TRACK_CODE = ''
            }else if (this.res_datas.status === 'warning_PO') {
              
              Swal.fire({
                icon: 'warning',
                title: 'Tracking'+ this.input.TRACK_CODE + ' ตรงกับเลข PO',
                showConfirmButton: false,
                timer: 3000
              });
              this.playAudioError();
              this.input.TRACK_CODE = '';
              
            }else if (this.res_datas.status === 'null') {
              
              
              this.dataService.insertTracking_confirmOutbound(this.input).subscribe(res=>{
                this.res_datas = res;
                if (this.res_datas.status === 'error1'||this.res_datas.status === 'error') {
                  Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.playAudioError();
                  this.input.TRACK_CODE = ''
                } else if (this.res_datas.status === 'null') {
                  Swal.fire({
                    icon: 'warning',
                    title: 'insert Tracking ไม่เข้า'+ this.input.TRACK_CODE,
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.playAudioError();
                  this.input.TRACK_CODE = ''
                  
                }else if (this.res_datas.status === 'success') {
                  this.input.TRACK_CODE = ''
                  this.data = this.res_datas.data
                  this.showdataPage = true;
                  this.input.LastTrack = this.res_datas.data[0].BILL_NO
                  this.input.count_qty = this.res_datas.data[0].count_qty
                  
                  if (this.dtElement.dtInstance) {
                    this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
                      dtInstance.destroy();
                      this.dtTrigger_outbound.next();
                    });
                  } else {
                    this.dtTrigger_outbound.next();
                  }

                  this.playAudioOK();
                    this.inputTrack.nativeElement.focus();
                }
        
              })
        
            }else if (this.res_datas.data[0].STATUS_DELIVERY === 'S' ) {
              Swal.fire({
                icon: 'warning',
                title: 'เลขที่ Tracking '+ this.input.TRACK_CODE ,
                html: 'ขนส่งรับสินค้าแล้ว' +  this.res_datas.data[0].delivery_no ,
                showConfirmButton: true,
                timer: 5000
              });
              this.input.TRACK_CODE = ''
              this.playAudioError();
            }else if (this.res_datas.status === 'warning_Track' ) { 

              Swal.fire({
                icon: 'warning',
                title:'ต้องการส่งสินค้าเพิ่ม ? ' ,
                html: 'Tracking '+ this.input.TRACK_CODE  +'แสกนรับสินค้าพาเลท' +this.res_datas.data[0].PALLET_NO + ' '+ 'วันที่'  +  this.res_datas.data[0].scandate,
                showCancelButton: true,
                confirmButtonColor: 'btn btn-success',
                cancelButtonColor: 'btn btn-danger',
              confirmButtonText: 'ยืนยัน',
              cancelButtonText: 'ยกเลิก'
            }).then((result) => {
              if (result.value) {
                this.dataService.update_Tracking_confirm_outbound2(this.input).subscribe(res=>{
                  this.res_datas = res;
                  if (this.res_datas.status === 'error') {
                    Swal.fire({
                      icon: 'error',
                      title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!,TSDC_CONFIRM_OUTBOUND',
                      showConfirmButton: false,
                      timer: 2500
                    });
                    this.playAudioError();
                    this.input.TRACK_CODE = ''
                  } else if (this.res_datas.status === 'success') {

                    this.input.TRACK_CODE = ''
                    this.data = this.res_datas.data
                    this.showdataPage = true;

                    if (this.dtElement.dtInstance) {
                      this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
                        dtInstance.destroy();
                        this.dtTrigger_outbound.next();
                      });
                    } else {
                      this.dtTrigger_outbound.next();
                    }


                    this.input.LastTrack = this.res_datas.data[0].BILL_NO
                    this.input.count_qty = this.res_datas.data[0].count_qty
                    
                    this.playAudioOK();
                    this.inputTrack.nativeElement.focus();
                  }
                })
              }
            });
              this.playAudioError();
            
            }
            })
          }
        });
      }else if (transport_name == null){
        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบรายชื่อขนส่ง' ,
          html: 'เลขที่ Tracking '+ this.input.TRACK_CODE ,
          showConfirmButton: true,
          timer: 5000
        });
        this.input.TRACK_CODE = ''
        this.playAudioError();
      }
        
    }
  }
  


  delete(id: number) {
    Swal.fire({
      title: 'ต้องการ ลบ'+ this.data[id].BILL_NO +'ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.value) {
        this.item_id.TRACK_CODE = this.data[id].BILL_NO;
        this.item_id.Pallet_NO = this.data[id].PALLET_NO;
        this.busy = this.dataService.deleteTracking_outbount(this.item_id).subscribe(res => {
        this.res_datas = res;
          if (this.res_datas.status === 'error') {
            console.log(res)
            Swal.fire({
              icon: 'error',
              title: 'มีข้อผิดพลาดในการลบ!',
              text: 'กรุณาตรวจติดต่อ ADMIN',
              showConfirmButton: false,
              timer: 2000
            });
            this.input.item = '';
          } else if (this.res_datas.status === 'success') {
            this.data = this.res_datas.data;
           this.showdataPage = true
           this.input.LastTrack = this.data[0].BILL_NO
           this.input.count_qty = this.data.length

           if (this.dtElement.dtInstance) {
            this.dtElement.dtInstance.then((dtInstance: DataTables.Api) => {
              dtInstance.destroy();
              this.dtTrigger_outbound.next();
            });
          } else {
            this.dtTrigger_outbound.next();
          }

  
          } else if (this.res_datas.status === 'null') {
            this.showdataPage = false
  
          }
        })
      }
    })
  }
  
  

  playAudioError() {
    

    let audio = new Audio();
    //audio.src = "../../../assets/audio/error.mp3";
    audio.src = "http://10.26.1.21/TSDC/assets/audio/error.mp3";
    audio.load();
    audio.play();

  }

  playAudioOK() {
    let audio = new Audio
    //('../../../assets/audio/ok.mp3');
    //audio.src = "../../../assets/audio/ok.mp3";
    //console.log(this.input);


    var TableCheck = this.input.TABLE_CHECK.substring(1, 3) % 2

    if (TableCheck == 1) {
      audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";
    } else if (TableCheck == 0) {
      audio.src = "http://10.26.1.21/TSDC/assets/audio/OK3.mp3";
    }else if(this.input.TABLE_CHECK == "CHOutb01" ){
      audio.src = "http://10.26.1.21/TSDC/assets/audio/OK3.mp3";
    }else if(this.input.TABLE_CHECK == "CHOutb02" ){
      audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";
    }else if(this.input.TABLE_CHECK == "CHOutb01" ){
      audio.src = "http://10.26.1.21/TSDC/assets/audio/OK3.mp3";
    }else{
      audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";
    }

    audio.load();
    audio.play();

  }

}


/* function startTime() {
  var today = new Date();
  var Datenow = today.toISOString().slice(0, 10);
  var h = today.getHours();
  var m = today.getMinutes();
  var s = today.getSeconds();
  m = checkTime(m);
  s = checkTime(s);
  document.getElementById("date")?.innerHTML = "เวลาพิมพ์" +" "+ Datenow + " " +  h + ":" + m + ":" + s ;
  //document.getElementById('date').innerHTML = "เวลาพิมพ์" +" "+ Datenow + " " +  h + ":" + m + ":" + s ;
  setTimeout(startTime, 500);
}

function checkTime(i) {
  if (i < 10) { i = "0" + i };
  return i;
} */
