import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
//import {MatButton} from '@angular/material/button';
import { DataService,TimeService } from '../../services/index'
import Swal from 'sweetalert2';
import { Observable, Subscription } from 'rxjs';
import { timeout } from 'rxjs/operators';

// ปุ่มที่ต้องรอคิวสแกนบันทึกหมดก่อนทำงาน (ดู whenScanIdle)
type ScanIdleAction = 'closeBox' | 'Rescan' | 'RescanAll' | 'CFOrder' | 'scanCon';
import { Router, ActivatedRoute } from '@angular/router';

declare var jQuery: any;

@Component({
  selector: 'app-audit-check',
  templateUrl: './audit-check.component.html',
  styleUrls: ['./audit-check.component.scss']
})
export class AuditCheckComponent implements OnInit {
  busy!: Subscription;
  @ViewChild('myModalBOX') myModalBOX!: ElementRef;
  @ViewChild('myModalSt') myModalSt!: ElementRef;
  @ViewChild('myModalZonePrint') myModalZonePrint!: ElementRef;
  @ViewChild('okBtn') okBtn!: ElementRef<HTMLButtonElement>;

  @ViewChild('inputcontainer') inputcontainer!: ElementRef;
  @ViewChild('inputItem') inputItem!: ElementRef;
  @ViewChild('inputbox') inputbox!: ElementRef;

  @ViewChild('Btn_printTrack') Btn_printTrack!: ElementRef; 

  
  zones = ['Zone F1A', 'Zone F1B','Zone 2 CoolRoom','Zone 3A', 'Zone 3B', 'Zone 3C'];

  isLoading = false;
  /** กันปิดกล่องซ้ำ (ยิงบาร์โค้ดกล่องซ้ำ/กดบันทึกหลังระบบไปเองแล้ว) รีเซ็ตทุกครั้งที่เปิดหน้าต่างปิดกล่อง */
  boxSubmitting = false;
  pageactive: any;

  dtOptions: any = {};
  dataCon: any = [];

  private sumcon: any = {};
  private sumcheck: any = {};
  today = new Date();
  Datenow = this.today.toISOString().slice(0, 10);
  Timenow = this.today.toISOString().slice(11, 16);

  public scanConPage = false;
  public scanItemPage = true;
  public alertcancel = false;
  public scanQtyPage = true;
  public pagePrintShear = true;
  public pagePrintCoverSheet = true;
  public pagePrintTrack = true;
  public pagePrintTrackAll = true;
  public pagePrint = true;
  public summaryPage = true;
  public pagePrintCancel = true;

  public ButtonprintCancel = false;
  public reButton = false;
  public box: any = {}

  public qtyFall = 0;

  public CheckWork: any;
  Block_order : any;

  BUTTONPRINT = false;
  res_summary: any = {};   ///////
  res_matchItemInCon: any = {};
  res_list: any = [];
  trackall: any = [];
  sumqty: any = [];
  res_QTY_equal: any = {};
  dataLACK_H: any = [];
  data: any = [];

  dataprintCoverSheet: any = [];
  dataprint: any = [];
  dataprintcancel: any = [];
  input: any = {};
  btn: any = {};
  dataprint_LIST_ITEM: any = [];
  printTimeShow: any = '';   // เวลาที่สั่งพิมพ์ (ใช้ debug อาการค้างที่ printer buffer)
  interval: any;
  user: any;
  box_size: any = [];
  view  = true;

  user_listCheckIn:  Array<any>  = [];
  user_listCheckHis:  Array<any>  = [];

  VAS: any = [];
  vasFormArray: Array<any> = [];

  Status_Print_Track = 'Y';

  constructor(
    private dataService: DataService,
    private timeService:TimeService,
    private router: Router,
    private route: ActivatedRoute,
  ) { }

  ngOnInit(): void {

    const d = this.route.snapshot.data;
    var page = Array();
    let array = {
      pagename: 'Check Order',
      active: 'Audit&Check',
      menubar: d['menubar'],
      version: d['version'],
      lastupdate: d['lastupdate']
    }
    page.push(array)
    this.pageactive = page;

    this.LOAD_USERTABLECHECK();
    this.LOAD_USERCheckin();
    this.loadVas()
    setTimeout(() => { this.focusInput_con() }, 200)
    this.interval = setInterval(() => this.focusInput_item(), 2000);
    this.btn.Box = true;
    this.btn.Re = true;

    this.btn.CoverSheet = true;
    this.btn.CFOrder = true;
    this.btn.Printbill = true;
    this.input.OnclickCoverSheet = false;


  }



  //this.input.sa  = JSON.parse(localStorage.getItem('currentUser') || '')

  /* focusScrollMethod = function getFocus() {

    var element = document.getElementById("YourElementId")
              //element.focus();
    //document.getElementById("id").focus();

     
    var elem = document.getElementById('result');
    if(typeof elem != null  ) {
      document.getElementById("result").focus();
    }


  }  */


  focusInput_item() {


    if (this.scanItemPage === false) {
      this.inputItem.nativeElement.focus();
    }
    if (this.pagePrint === false){
      this.Btn_printTrack.nativeElement.focus();
    }
    
   
  }

  focusInput_con() {

    if (this.scanConPage === false) {
      this.inputcontainer.nativeElement.focus();
    }
  }

  checkout(i:number){
    var U_checkout = this.user_listCheckIn[i];
   this.busy =  this.dataService.User_checkout(U_checkout).subscribe(res => {
      this.user = res
      if (this.user.status === 'error') {
        console.log(res)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          text: 'User_checkout',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (this.user.status === 'success') {
        this.LOAD_USERCheckin();
      }

    })
 }

 LOAD_USERCheckin() {

  const user = JSON.parse(localStorage.getItem('currentUser') || '');
  this.input.USER_CHECK = user.WORKER_ID;
  this.input.TABLE_CHECK = this.input.USER_CHECK
  this.busy = this.dataService.load_checkinPack(this.input).subscribe(res => {
    //console.log( res);
    this.user = res

    if (this.user.status === 'error') {
      console.log(res);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
        text: 'LOAD_USER CheckIn:' + user.data,
        showConfirmButton: false,
        timer: 2500
      })
    } else if(this.user.status === 'null'){
      this.input.sumusercheck = 0;
      this.user_listCheckIn = [];
    }
    else if (this.user.status === 'success') {
      this.input.sumusercheck = this.user.data.length;
      this.user_listCheckIn = this.user.data;
    }

  })
}
  CHECK_tracksum_qty() {

    this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
      var data: any = res;
      console.log('checkt',data)
      if (data.status === 'success') {
        if (data.data[0].TRACKSUM_QTY == null) {
          this.btn.Box = true;
          this.btn.Re = true
          //console.log('ปิด re')

        } else {
          if(this.Status_Print_Track == 'N'){
            this.btn.Box = true;
          }else{
            this.btn.Box = false;
          }
          //this.btn.Box = false;
          this.btn.Re = false
         // console.log('เปิด re')

          if (this.input.STATUS_DATA == 'N' && this.btn.Box == true && this.input.ORDER_TYPE == 'CF_ORDER') {
            this.btn.CFOrder = false;
          } else if (this.input.STATUS_DATA == 'N' && this.btn.Box == false && this.input.ORDER_TYPE == 'CF_ORDER') {
            this.btn.CFOrder = true;
          }

          this.input.tracksum_qty = data.data[0].TRACKSUM_QTY
          Swal.fire({
            icon: 'warning',
            title: 'สินค้าตรวจเช็คค้างไว้',
            html: 'จำนวน ' + '<font color="blue">' + this.input.tracksum_qty + '</font>' + 'ชิ้น',
            showConfirmButton: false,
            timer: 2000
          })
        }

      } else if (data.status === 'error') {
        console.log(data);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          showConfirmButton: false,
          timer: 2500
        });
      }
    })

  }

  Rescan() {

    this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
      var data: any = res
      this.input.tracksum_qty = data.data[0].TRACKSUM_QTY
      Swal.fire({
        title: 'สแกนสินค้าใหม่ที่ยังไม่ทำการปิดกล่อง ?',
        html: 'จำนวน ' + '<font color="blue">' + this.input.tracksum_qty + '</font>' + 'ชิ้น',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        backdrop: false,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก'
      }).then((result) => {
        if (result.value) {
          this.busy = this.dataService.Rescan_checkitem(this.input).subscribe(res => {
            var data: any = res;
            if (data.status === 'success') {
              this.summaryConCheck();
              this.btn.Box = true;
              this.btn.Re = true
              //console.log('ปิด re')
              if (this.input.STATUS_DATA == 'N' && this.btn.Box == true && this.input.ORDER_TYPE == 'CF_ORDER') {
                this.btn.CFOrder = false;
              } else if (this.input.STATUS_DATA == 'N' && this.btn.Box == false && this.input.ORDER_TYPE == 'CF_ORDER') {
                this.btn.CFOrder = true;
              }

            } else if (data.status === 'error') {
              console.log(data);
              Swal.fire({
                icon: 'error',
                title: 'Error Rescan',
                showConfirmButton: false,
                timer: 2500
              });
            }

          })
          // setTimeout(() => { this.focusInput_item() }, 150)
        }
      })
    })

  }
  RescanAll() {
    Swal.fire({
      title: 'ต้องการตรวจสอบใหม่ทั้งหมดหรือไม่ ?',
      html: 'Container: ' + '<font color="blue">' + this.input.CONTAINER_ID + '</font>',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      backdrop: false,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.value) {
        this.busy = this.dataService.Rescancheckitem_all(this.input).subscribe(res => {
          var data: any = res;
          if (data.status === 'success'){
            this.summaryConCheck();
            this.CHECK_tracksum_qty();

          }
        })
      } 
    })
  }


  closeBox() {
    console.log('1')
    this.input.BOX_SIZE = ''
    this.boxSubmitting = false;
    this.input.OnclickCoverSheet = false;
    this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
      var data: any = res;
      //console.log(data)
      //console.log(data.data[0].TRACKSUM_QTY)
      if (data.status === 'success') {
        if (data.data[0].TRACKSUM_QTY == null) {
          this.btn.Box = true;
          this.btn.Re = true;
        } else {
          if(this.Status_Print_Track == 'N'){
            this.btn.Box = true;
          }else{
            this.btn.Box = false;
          }
          //this.btn.Box = false;
          this.btn.Re = false;
          this.input.tracksum_qty = data.data[0].TRACKSUM_QTY
          if(this.Status_Print_Track == 'N'){
            
            this.dataService.UpdateCheckdate(this.input).subscribe(res => {
              var data: any = res
              if(data.status == 'success'){
                this.Sweetalert();
                if(this.view == false){
                  this.Newscan();
                }

              }else{
                Swal.fire({
                  icon: 'warning',
                  title: 'update CHECK_DATE ไม่สำเร็จ',
                  showConfirmButton: false,
                  timer: 2500
                })
              }
            })
            
          }else{
            jQuery(this.myModalBOX.nativeElement).modal('show');
          }
          //jQuery(this.myModalBOX.nativeElement).modal('show');
          
          //this.inputbox.nativeElement.focus()
          this.interval = setInterval(() => this.inputbox.nativeElement.focus(), 500);   
         //this.interval = setInterval(() => this.inputItem.nativeElement.focus(), 100000000);

          this.check_size();
         
        }

      } else if (data.status === 'error') {
        console.log(data);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          showConfirmButton: false,
          timer: 2500
        });
      }
    })


  }

  async Sweetalert() {
    await Swal.fire({
      icon: 'success',
      title: 'บันทึกข้อมูลเรียบร้อย',
      showConfirmButton: false,
      timer: 2500
    })
}

  checkBoxVas(Vas: string, isChecked: any) {

    if (isChecked.currentTarget.checked == true) {
      this.vasFormArray.push(Vas);
    } else {
      let index = this.vasFormArray.indexOf(Vas);
      this.vasFormArray.splice(index, 1);
    }
    //console.log(this.vasFormArray);
  }


  // VAS ที่ติ๊กไว้ให้อัตโนมัติทุกออเดอร์ (เทียบชื่อแบบไม่สนตัวพิมพ์เล็ก/ใหญ่)
  readonly DEFAULT_VAS_KEYWORD = 'bubble';

  loadVas() {
    this.vasFormArray = [];
    this.dataService.tsdc_pick_vas().subscribe(res => {
      var data: any = res
      if (data.status === 'success') {
        this.VAS = data.data
        this.resetVasDefault();
        //console.log(this.VAS)
      }
    })
  }

  // ตั้ง VAS กลับเป็นค่า default (ติ๊ก Bubble ไว้) เรียกตอนโหลดหน้าและตอนเริ่มออเดอร์ใหม่
  resetVasDefault() {
    this.vasFormArray = (this.VAS || [])
      .map((v: any) => v.VAS_NAME)
      .filter((name: string) => (name || '').toLowerCase().indexOf(this.DEFAULT_VAS_KEYWORD) > -1);
    // clone object เพื่อให้ *ngFor วาด checkbox ใหม่ ไม่งั้น [checked] ที่ค่าเดิมเป็น true
    // จะไม่ถูก set ซ้ำ ถ้าออเดอร์ก่อนหน้าผู้ใช้เอาติ๊ก Bubble ออก
    this.VAS = (this.VAS || []).map((v: any) => ({ ...v }));
  }


  /* reloadComponent() {
    location.reload();
  } */


  scanCon() {
    this.view = true;
    this.scanConPage = false;
    this.scanItemPage = true;
    this.btn.Box = true;
    this.btn.Re = true;
    //console.log('ปิด re')
    this.btn.CoverSheet = true;
    this.btn.Printbill = true;
    this.input = {};
    this.resetVasDefault();
    this.trackall = [];
    this.pagePrintTrack = true;
    this.pagePrintTrackAll = true;
    this.pagePrint = true
    this.pagePrintCoverSheet = true;
    this.pagePrintShear = true;
    this.pagePrintCancel = true;
    this.LOAD_USERTABLECHECK();
    setTimeout(() => { this.focusInput_item() }, 2000);
    setTimeout(() => { this.focusInput_con() }, 1000);
    //this.interval = setInterval(() => this.focusInput_item(), 3000);
    //console.log(this.input)
  }


  LOAD_USERTABLECHECK() {

    const user = JSON.parse(localStorage.getItem('currentUser') || '');
    this.input.USER_CHECK = user.WORKER_ID;
    this.input.TABLE_CHECK = this.input.USER_CHECK
    console.log(this.input.TABLE_CHECK)
    this.busy = this.dataService.LOAD_USERTABLECHECK(this.input).subscribe(res => {
      //console.log( res);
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
        this.input.PIN_CODE = this.user.data[0].PIN_CODE
        //console.log(this.input);
      }

    })
  }

  /* คนเดิมที่โต๊ะเดิม ไม่ต้องบันทึกซ้ำทุกกล่อง — บันทึกเฉพาะตอนเปลี่ยนคน
     เดิมยิงทุกครั้งที่สแกน CONTAINER วันหนึ่งได้ 16,000 แถวจากคนจริงแค่ 176 ชุด
     ติดวันที่ไว้ด้วย เผื่อเปิดหน้าค้างข้ามวัน วันใหม่จะได้บันทึกใหม่ */
  lastCheckedInKey = '';

  tablecheck_user() {
    /*  const user = JSON.parse(localStorage.getItem('currentUser') || '');
     this.input.USER_CHECK = user.WORKER_ID;
     this.input.TABLE_CHECK = this.input.USER_CHECK */
    this.input.WORKING_TYPE = 'Check';
    const key = this.input.PIN_CODE + '|' + new Date().toDateString();
    if (this.input.PIN_CODE && key === this.lastCheckedInKey) { return; }
    this.dataService.insert_user_tablecheck2(this.input).subscribe(res => {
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
        this.lastCheckedInKey = key;
        this.LOAD_USERTABLECHECK();
      }

    })
  }

  WorkType() {

    this.alertcancel = false;
    this.ButtonprintCancel = false;
    this.dataService.CheckWork_ug(this.input).subscribe(res => {
      this.CheckWork = res;
      
      if (this.CheckWork.status === 'error') {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (this.CheckWork.status === 'null') {
        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
          showConfirmButton: false,
          timer: 2500
        });
        this.input.CONTAINER_ID = ''
      } else if (this.CheckWork.status === 'success') {
        this.input.ORDER_TYPE = this.CheckWork.data[0].ORDER_TYPE;
        this.input.shipment_id = this.CheckWork.data[0].SHIPMENT_ID;
        this.input.COMPANY = this.CheckWork.data[0].COMPANY;
        this.input.ORDER_DATE = this.CheckWork.data[0].ORDER_DATE;
        this.input.SELLER_NO = this.CheckWork.data[0].SELLER_NO;

        this.tablecheck_user();

        this.dataService.Checkorder_block(this.input).subscribe(res => {
          this.Block_order = res;
         if(this.Block_order.status == 'error'){
           Swal.fire({
             icon: 'error',
             title: 'เกิดข้อผิดพลาด Check รายการ block order ไม่ได้ ',
             showConfirmButton: false,
             timer: 2500
           });

           return;
         }else
         { 
            if (this.input.ORDER_TYPE == 'ONLINE' || this.input.ORDER_TYPE == 'CANCEL') {
              console.log('ONLINE');
              this.dataService.CheckConOnline(this.input).subscribe(res => {
                var data: any = res
                this.sumqty = data.data
                if (data.status === 'error') {
                  console.log(data);
                  Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
                    showConfirmButton: false,
                    timer: 2500
                  });
                } else if (data.status === 'null') {
                  console.log(data);
                  Swal.fire({
                    icon: 'warning',
                    title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.input.CONTAINER_ID = ''
                } else if (data.status === 'success') {
                  this.Status_Print_Track = this.sumqty[0].Print_Tracking
                  this.input.shipment_id = this.sumqty[0].shipment_id
                  this.input.SELLER_NO = this.sumqty[0].SELLER_NO
                  this.input.BRAND = this.sumqty[0].USER_DEF5
                  this.input.SHIPPING_NAME = this.sumqty[0].SHIPPING_NAME
                  this.input.TCHANNEL = this.sumqty[0].TCHANNEL
                  this.input.SUMCHECK = this.sumqty[0].SUMCHECK
                  this.input.b = this.sumqty[0].USER_DEF5.substring(0, 1);
                  this.input.d = this.sumqty[0].USER_DEF5.substring(1, 2);
                  this.input.p = this.sumqty[0].USER_DEF5.substring(2, 3);

                  if (this.Block_order.status === 'success' && this.Block_order.data[0].FNBlock_type == 1) {
                    Swal.fire({
                      title:'Block : '+ this.Block_order.data[0].FTBlock_title,
                      html: 'รายละเอียด : '+ this.Block_order.data[0].FTBlock_desc ,
                      icon: 'warning',
                      showCancelButton: false,
                      confirmButtonColor: '#d33',
                      backdrop: false,
                      confirmButtonText: 'ตกลง',
                    }).then((result) => {
                      if (result.value) {
                        this.CheckWork.status = 'Block order',
                        this.scanCon();
                      }
                    })
                
                  }else {

                    // เริ่มงานทันที ไม่ถาม "คุณต้องการเริ่มงานนี้หรือไม่" แล้ว (17 ต.ค. 2026)
                    
                    if(this.Block_order.status === 'success' && this.Block_order.data[0].FNBlock_type == 2){
                      Swal.fire({
                        title:'แจ้งเตือน : '+ this.Block_order.data[0].FTBlock_title,
                        html: 'รายละเอียด : '+this.Block_order.data[0].FTBlock_desc ,
                        icon: 'warning',
                        showCancelButton: false,
                        confirmButtonColor: '#d33',
                        backdrop: false,
                        confirmButtonText: 'ตกลง',
                      }).then((result) => {
                        if (result.value) {
                          this.dataService.CheckOrder_Cancel(this.input).subscribe(res => {
                            var ordercancel: any = res
                            console.log(ordercancel);
                            if (ordercancel.status === 'error') {
                                console.log(data);
                                Swal.fire({
                                  icon: 'error',
                                  title: 'Get ONLINE_ORDER_CANCEL Error!',
                                  showConfirmButton: false,
                                  timer: 2500
                                });
                                this.playAudioError();
                            }
                            else if(ordercancel.status === 'success'){
                              this.alertcancel = true;
                              this.ButtonprintCancel = true;
                              //setTimeout(() => { this.printcancel() }, 250)
                           
                            }
                          });

                          this.summaryConCheck();
                          this.CHECK_tracksum_qty();
                          this.scanConPage = true;
                          this.scanItemPage = false;
                          this.summaryPage = true;
                          setTimeout(() => { this.focusInput_item() }, 150)

                        }
                      })
                    }else{
                      
                      this.dataService.CheckOrder_Cancel(this.input).subscribe(res => {
                        var ordercancel: any = res
                        console.log(ordercancel);
                        if (ordercancel.status === 'error') {
                            console.log(data);
                            Swal.fire({
                              icon: 'error',
                              title: 'Get ONLINE_ORDER_CANCEL Error!',
                              showConfirmButton: false,
                              timer: 2500
                            });
                            this.playAudioError();
                        }
                        else if(ordercancel.status === 'success'){
                          this.alertcancel = true;
                          this.ButtonprintCancel = true;
                          //setTimeout(() => { this.printcancel() }, 250)
                        }
                      });

                      this.summaryConCheck();
                      this.CHECK_tracksum_qty();
                      this.scanConPage = true;
                      this.scanItemPage = false;
                      this.summaryPage = true;
                      setTimeout(() => { this.focusInput_item() }, 150)
                    }
                  }
              }
                
              })
            } else if (this.input.ORDER_TYPE == 'OFFLINE') {
              
      

              this.dataService.CheckConOffline(this.input).subscribe(res => {
                var data: any = res
                this.sumqty = data.data
                console.log(data);
                if (data.status === 'error') {
                  console.log(data);
                  Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
                    showConfirmButton: false,
                    timer: 2500
                  });
                } else if (data.status === 'null') {

                  Swal.fire({
                    icon: 'warning',
                    title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.input.CONTAINER_ID = ''
                } else if (data.status === 'success') {

                  this.input.shipment_id = this.sumqty[0].shipment_id
                  this.input.SELLER_NO = this.sumqty[0].SELLER_NO
                  this.input.BILL_N8_BLH = this.sumqty[0].BILL_N8_BLH
                  this.input.BILL_NO = this.sumqty[0].BILL_NO
                  this.input.STORE_ADDRESS = this.sumqty[0].STORE_ADDRESS
                  this.input.CORNER_ID_BLH = this.sumqty[0].CORNER_ID_BLH
                  this.input.BILL_DATE = this.sumqty[0].BILL_DATE
                  this.input.SITE_ID_BLH = this.sumqty[0].SITE_ID_BLH
                  this.input.BATCH_CODE = this.sumqty[0].BATCH_CODE
                  this.input.TRANSPORT_ID = this.sumqty[0].TRANSPORT_ID
                  this.input.TRANSPORT_NAME = this.sumqty[0].TRANSPORT_NAME
                  this.input.BRAND = this.sumqty[0].USER_DEF5
                  this.input.BRAND_NAME = this.sumqty[0].BRAND_NAME
                  this.input.SHIPPING_NAME = this.sumqty[0].STORE_NAME
                  this.input.SUMCHECK = this.sumqty[0].SUMCHECK
                  this.input.TCHANNEL = 'Offline'
                  this.input.b = this.sumqty[0].USER_DEF5.substring(0, 1);
                  this.input.d = this.sumqty[0].USER_DEF5.substring(1, 2);
                  this.input.p = this.sumqty[0].USER_DEF5.substring(2, 3);

                  // เริ่มงานทันที ไม่ถาม "คุณต้องการเริ่มงานนี้หรือไม่" แล้ว (17 ต.ค. 2026)
                  this.summaryConCheck();
                  this.CHECK_tracksum_qty();
                  this.scanConPage = true;
                  this.scanItemPage = false;
                  this.summaryPage = true;
                  // setTimeout(() => { this.focusInput_item() }, 150)
                }
              })
            } else if (this.input.ORDER_TYPE == 'SORTER') {
              //console.log('SORTER');
              this.dataService.CheckConSorter(this.input).subscribe(res => {
                var data: any = res
                this.sumqty = data.data
                if (data.status === 'error') {
                  console.log(data)
                  Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
                    showConfirmButton: false,
                    timer: 2500
                  });
                } else if (data.status === 'null') {

                  Swal.fire({
                    icon: 'warning',
                    title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.input.CONTAINER_ID = ''
                } else if (data.status === 'success') {
                  this.input.shipment_id = this.sumqty[0].BATCH_CODE
                  this.input.SELLER_NO = 'SORTER'
                  this.input.BRAND = this.sumqty[0].BRAND
                  this.input.SUMCHECK = this.sumqty[0].SUMCHECK
                  this.input.b = this.sumqty[0].PRODUCT_BHS.substring(0, 1);
                  this.input.d = this.sumqty[0].PRODUCT_BHS.substring(1, 2);
                  this.input.p = this.sumqty[0].PRODUCT_BHS.substring(2, 3);

                  // เริ่มงานทันที ไม่ถาม "คุณต้องการเริ่มงานนี้หรือไม่" แล้ว (17 ต.ค. 2026)

                  this.summaryConCheck();
                  this.scanConPage = true;
                  this.scanItemPage = false;
                  this.summaryPage = true;
                }
              })
            } else if (this.input.ORDER_TYPE == 'CF_ORDER') {
              
              this.dataService.CheckCon_Orderconfirm(this.input).subscribe(res => {
                var data: any = res
                this.sumqty = data.data
                if (data.status === 'error') {
                  console.log(data);
                  Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
                    showConfirmButton: false,
                    timer: 2500
                  });
                } else if (data.status === 'null') {

                  Swal.fire({
                    icon: 'warning',
                    title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
                    showConfirmButton: false,
                    timer: 2500
                  });
                  this.input.CONTAINER_ID = ''
                } else if (data.status === 'success') {

                  this.input.shipment_id = this.sumqty[0].shipment_id
                  this.input.SELLER_NO = this.sumqty[0].SELLER_NO
                  this.input.BILL_N8_BLH = this.sumqty[0].BILL_N8_BLH
                  this.input.BILL_NO = this.sumqty[0].BILL_NO
                  this.input.STORE_ADDRESS = this.sumqty[0].STORE_ADDRESS
                  this.input.CORNER_ID_BLH = this.sumqty[0].CORNER_ID_BLH
                  this.input.BILL_DATE = this.sumqty[0].BILL_DATE
                  this.input.SITE_ID_BLH = this.sumqty[0].SITE_ID_BLH
                  this.input.BATCH_CODE = this.sumqty[0].BATCH_CODE
                  this.input.TRANSPORT_ID = this.sumqty[0].TRANSPORT_ID
                  this.input.TRANSPORT_NAME = this.sumqty[0].TRANSPORT_NAME
                  this.input.BRAND = this.sumqty[0].USER_DEF5
                  this.input.BRAND_NAME = this.sumqty[0].BRAND_NAME
                  this.input.SHIPPING_NAME = this.sumqty[0].STORE_NAME
                  this.input.TCHANNEL = 'CF_ORDER'
                  this.input.STATUS_DATA = this.sumqty[0].STATUS_DATA
                  this.input.SUMCHECK = this.sumqty[0].SUMCHECK
                  this.input.b = this.sumqty[0].USER_DEF5.substring(0, 1);
                  this.input.d = this.sumqty[0].USER_DEF5.substring(1, 2);
                  this.input.p = this.sumqty[0].USER_DEF5.substring(2, 3);

                  // เริ่มงานทันที ไม่ถาม "คุณต้องการเริ่มงานนี้หรือไม่" แล้ว (17 ต.ค. 2026)
                  this.summaryConCheck();
                  this.CHECK_tracksum_qty();
                  this.scanConPage = true;
                  this.scanItemPage = false;
                  this.summaryPage = true;

                  if (this.input.STATUS_DATA == 'N' && this.btn.Box == true) {
                    this.btn.CFOrder = false;
                  } else if (this.input.STATUS_DATA == 'N' && this.btn.Box == false) {
                    this.btn.CFOrder = true;
                  } else if (this.input.STATUS_DATA == 'S') {
                    this.btn.CFOrder = true;
                    this.btn.CoverSheet = false;
                    this.btn.Printbill = false;
                  }

                  //setTimeout(() => { this.focusInput_item() }, 300)
                }
              })
            } else if (this.input.ORDER_TYPE == 'DHL'){
              Swal.fire({
                icon: 'warning',
                title: 'เป็นงาน Order ช่องทาง DHL ให้นำส่งคืนผู้รับผิดชอบ"',
                showConfirmButton: false,
                timer: 3000
              });
              this.input.CONTAINER_ID = ''
            }
            else {
              Swal.fire({
                icon: 'warning',
                title: 'Work type ไม่ถูกต้อง',
                showConfirmButton: false,
                timer: 2500
              });
              this.input.CONTAINER_ID = ''
            }
         }
        })
      }
    })
  }

  summaryConCheck() {

    if (this.input.ORDER_TYPE != 'SORTER') {
      this.loadallsum()
      this.loadTracking()
      console.log('20');
      this.dataService.summaryCon(this.input).subscribe(res => {

        var data: any = res
        if (data.status === 'error') {
          console.log(data)
          Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
            showConfirmButton: false,
            timer: 2500
          });
        } else if (data.status === 'null') {

          Swal.fire({
            icon: 'warning',
            title: 'ไม่พบข้อมูล',
            showConfirmButton: false,
            timer: 2500
          });
        } else if (data.status === 'success') {
          this.res_list = data.data;
          //console.log(this.res_list[0].MaxBox_NO)
          this.input.MaxBox_NO = this.res_list[0].MaxBox_NO

          if (this.res_list?.some((item: any) => item.ITME_CANCEL === 'CANCEL')) {
            this.ButtonprintCancel = true;
          }

        }
      })
    } else {
      this.loadallsumSorter()
      this.dataService.summaryConSorter(this.input).subscribe(res => {
        var data: any = res
        if (data.status === 'error') {
          console.log(data)
          Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
            showConfirmButton: false,
            timer: 2500
          });
        } else if (data.status === 'null') {

          Swal.fire({
            icon: 'warning',
            title: 'ไม่พบข้อมูล',
            showConfirmButton: false,
            timer: 2500
          });
        } else if (data.status === 'success') {
          this.res_list = data.data;
          this.input.MaxBox_NO = '0'
        }
      })
    }


  }
  loadTracking() {

    this.dataService.loadTracking(this.input).subscribe(res => {
      var data: any = res
      this.trackall = data.data
      if (!this.trackall) {
      } else {
        this.input.MaxBox_NO = this.trackall[0].MaxBox_NO;
        if (this.input.ORDER_TYPE == 'OFFLINE') {
          this.btn.CoverSheet = false;
          //this.CHECK_tracksum_qty();
        } else if (this.input.ORDER_TYPE == 'CF_ORDER') {


          //this.CHECK_tracksum_qty();
        }
      }
    })
  }

  CFOrder() {
    console.log('ยืนยัน order');

    Swal.fire({
      title: 'คุณต้องการปิดงาน Orderนี้ ?',
      html: 'ถ้ากดยืนยันแล้วไม่สามารถแก้ไขได้อีก!!!',
      // html: 'ASN_NO: ' + '<font color="blue">' + this.input.ASN_NO + '</font>',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      backdrop: false,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.value) {
        this.dataService.checkstatusUpdateConfirmOrder(this.input).subscribe(res => {
          var data: any = res
          console.log(data.status);
          if (data.status === 'error') {
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
              showConfirmButton: false,
              timer: 2500
            });
          } else if (data.status === 'success') {
            Swal.fire({
              icon: 'error',
              title: 'Order นี้ มีการปิดงานไปแล้ว!!!',
              showConfirmButton: false,
              timer: 2500
            });
          } else if (data.status === 'null') {

            console.log('update + insert');
            this.dataService.UpdateConfirmOrder(this.input).subscribe(res => {
              var data: any = res

              if (data.status === 'error') {
                console.log(data);
                Swal.fire({
                  icon: 'error',
                  title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
                  showConfirmButton: false,
                  timer: 2500
                });
              } else if (data.status === 'success') {
                Swal.fire({
                  icon: 'success',
                  title: 'บันทึกข้อมูลเรียบร้อยแล้ว',
                  showConfirmButton: false,
                  timer: 2500
                });
                this.loadallsum();
                this.btn.CoverSheet = false;
                this.btn.Printbill = false;
                this.btn.CFOrder = true;
              }
            })

          }
        })
      } else {
        return
      }
    })


  }


  loadallsum() {
    this.dataService.CheckCon(this.input).subscribe(res => {
      var data: any = res
      this.sumqty = data.data

      //console.log(this.sumqty[0].SUMCHECK);
      //console.log(this.sumqty[0].SUMCON);

      if (data.status === 'error') {
        console.log(data)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (data.status === 'null') {

        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
          showConfirmButton: false,
          timer: 2500
        });
        this.input.CONTAINER_ID = ''
      } else if (data.status === 'success') {
        this.sumcon = this.sumqty[0].SUMCON
        this.sumcheck = this.sumqty[0].SUMCHECK
        this.input.SUMCHECK = this.sumqty[0].SUMCHECK
       

        //   //console.log(this.sumcon + 'sumcon');
        //  //console.log(this.sumcheck + 'sumcheck');

        if (this.sumcon == this.sumcheck && this.res_summary.QTY_CHECK == this.res_summary.QTY_PICK) {

          this.playAudioNice();
          this.closeBox();
          if(this.Status_Print_Track == 'N'){
            this.btn.Box = true;
          }else{
            this.btn.Box = false;
          }
          //this.btn.Box = false
          this.btn.Re = false
          //console.log('เปิด re')

          
        }

        if (this.input.STATUS_DATA == 'N' && this.btn.Box == true && this.input.ORDER_TYPE == 'CF_ORDER') {
          this.btn.CFOrder = false;
        } else if (this.input.STATUS_DATA == 'N' && this.btn.Box == false && this.input.ORDER_TYPE == 'CF_ORDER') {
          this.btn.CFOrder = true;
        }

        this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
          var data: any = res
          console.log(data);
          if(data.status != 'null'){

            this.input.tracksum_qty = data.data[0].TRACKSUM_QTY
          }
          if(this.input.tracksum_qty == null){
            this.btn.Re = true
          }else{
            this.btn.Re = false
          }
        })
        

        if (this.sumcon == this.sumcheck) {
          this.BUTTONPRINT = true;

        } else {
          //console.log('ไม่เท่ากัน');
        }




      }
    })
  }


  loadallsumSorter() {

    const user = JSON.parse(localStorage.getItem('currentUser') || '');
    this.input.TABLE_CHECK = user.WORKER_ID;
    //console.log(this.input.TABLE_CHECK + 'TABLE');


    this.dataService.CheckConSorter(this.input).subscribe(res => {
      var data: any = res
      this.sumqty = data.data
      //console.log(this.sumqty[0].SUMCHECK);
      //console.log(this.sumqty[0].SUMCON);

      if (data.status === 'error') {
        console.log(data)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (data.status === 'null') {

        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล CONTAINER นี้ หรือ PIN CODE ไม่ถูกต้อง',
          showConfirmButton: false,
          timer: 2500
        });
        this.input.CONTAINER_ID = ''
      } else if (data.status === 'success') {
        this.sumcon = this.sumqty[0].SUMCON
        this.sumcheck = this.sumqty[0].SUMCHECK
        this.input.SUMCHECK = this.sumqty[0].SUMCHECK
        this.btn.Re = true;

   
        //   //console.log(this.sumcon + 'sumcon');
        //  //console.log(this.sumcheck + 'sumcheck');

        if (this.sumcon == this.sumcheck && this.res_summary.QTY_CHECK == this.res_summary.QTY_PICK) {

          this.playAudioNice();
          this.dataService.UpdateCheckdateSorter(this.input).subscribe(res => {
            //var data: any = res
            //console.log(data.status);
          })


        }
      }
    })
  }

  // ---- คิวสแกนสินค้า ----
  // ช่องสแกนผูกกับ scanText แยกจาก input.ITEM_ID_BARCODE ที่ส่งให้ API
  // ยิงชิ้นถัดไประหว่างที่ชิ้นก่อนยังบันทึกไม่เสร็จ → เข้าคิว แล้วบันทึกทีละชิ้นตามลำดับ
  // (เดิมช่องสแกนผูกกับ input.ITEM_ID_BARCODE ตรงๆ ยิงเร็วแล้วบาร์โค้ดสองตัวต่อกัน/รอบสแกนวิ่งซ้อน
  //  ทำให้ QTY_CHECK ใน TSDC_PICK_CHECK_NEW ไม่ตรงกับ TSDC_PICK_CHECK_BOX_CONTROL_DETAIL_NEW)
  scanText = '';
  scanLocked = false;   // มี popup แจ้งเตือนจากการสแกนเปิดอยู่ → ปิดช่องสแกนจนกว่าจะปิด popup
  private scanQueue: string[] = [];
  private scanRunning = false;

  get scanBusy(): boolean {
    return this.scanRunning || this.scanQueue.length > 0;
  }

  CheckItemInCon() {
    const barcode = (this.scanText || '').trim();
    this.scanText = '';
    if (!barcode || this.scanLocked) { return; }
    this.scanQueue.push(barcode);
    this.runScanQueue();
  }

  private async runScanQueue() {
    if (this.scanRunning) { return; }
    this.scanRunning = true;
    // ชิ้นที่ไม่ผ่านในรอบนี้ — ชิ้นอื่นที่เข้าคิวไว้แล้วยังบันทึกต่อตามปกติ
    // (หน้างานแยกชิ้นที่มีปัญหาออก แล้วยิงตัวอื่นต่อ ไม่ค่อยปล่อยมือมาจับเมาส์)
    const failed: { barcode: string, title: string, detail: string }[] = [];
    try {
      while (this.scanQueue.length) {
        const barcode = this.scanQueue.shift() as string;
        this.input.ITEM_ID_BARCODE = barcode;
        let counted = false;
        try {
          counted = await this.processScan();
        } catch (err) {
          console.log(err);
          this.scanFailPopup();
        }
        if (!counted) {
          // ไม่ทำปุ่มที่กดรอไว้ (เช่นปิดกล่อง) และปิดช่องสแกนไม่รับชิ้นใหม่จนกว่าจะปิด popup
          this.pendingAction = null;
          this.scanLocked = true;
          const p = this.openScanPopup();
          failed.push({ barcode, title: p ? p.title : 'บันทึกไม่สำเร็จ', detail: p ? p.detail : '' });
        }
      }
    } finally {
      this.scanRunning = false;
    }

    if (failed.length) {
      this.showScanFailures(failed);
      this.unlockScanWhenPopupClosed();
    } else if (this.pendingAction) {
      const action = this.pendingAction;
      this.pendingAction = null;
      Swal.close();
      this[action]();
    }
  }

  // ปุ่มที่อ่าน/แก้ยอดกล่อง ต้องรอให้คิวสแกนบันทึกหมดก่อน
  // คิวยังไม่ว่าง → ขึ้น toast ค้างไว้ (ไม่แย่ง focus ช่องสแกน ยิงต่อได้) แล้วทำให้เองเมื่อคิวว่าง
  // กดซ้ำระหว่างรอ = ทำครั้งเดียว (ตัวล่าสุด)
  private pendingAction: ScanIdleAction | null = null;

  whenScanIdle(action: ScanIdleAction) {
    if (!this.scanBusy) {
      this[action]();
      return;
    }
    this.pendingAction = action;
    Swal.fire({
      toast: true,
      position: 'top',
      icon: 'info',
      title: 'กำลังบันทึกสินค้าที่ยิงไว้ รอสักครู่',
      showConfirmButton: false,
    });
  }

  // popup เตือนที่เปิดอยู่ตอนนี้ (ไม่นับ toast "กำลังบันทึก")
  private openScanPopup(): { title: string, detail: string } | null {
    const popup = Swal.isVisible() ? Swal.getPopup() : null;
    if (!popup || popup.classList.contains('swal2-toast')) { return null; }
    return {
      title: Swal.getTitle()?.textContent || '',
      detail: Swal.getHtmlContainer()?.textContent || ''
    };
  }

  // ไม่ผ่านชิ้นเดียว → ใช้ popup ของมันเอง (หยุดนับเวลา + ปุ่มตกลง ไม่ให้หายก่อนอ่าน)
  // หลายชิ้น → popup ทับกันจนเห็นแค่อันสุดท้าย รวมเป็น popup สรุปอันเดียว
  private showScanFailures(failed: { barcode: string, title: string, detail: string }[]) {
    if (failed.length === 1 && this.openScanPopup()) {
      Swal.stopTimer();
      Swal.update({ showConfirmButton: true, confirmButtonText: 'ตกลง' });
      return;
    }
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    Swal.fire({
      icon: 'warning',
      title: 'สินค้า ' + failed.length + ' ชิ้น ไม่ถูกนับ',
      html: failed.map(f => '<font color="red">' + esc(f.barcode) + '</font> : <b>' + esc(f.title) + '</b>' +
        (f.detail ? '<br><small>' + esc(f.detail) + '</small>' : '')).join('<hr style="margin:6px 0">'),
      showConfirmButton: true,
      confirmButtonText: 'ตกลง',
      backdrop: false,
      allowEnterKey: false,
    });
  }

  private unlockScanWhenPopupClosed() {
    const wait = setInterval(() => {
      if (Swal.isVisible()) { return; }
      clearInterval(wait);
      this.scanLocked = false;
      // มีหน้าต่างปิดกล่องเปิดอยู่ (เช่นเปิดเองตอน tracking ครบ) ไม่ดึง focus ไปช่องสแกนสินค้า
      if (!document.querySelector('.modal.show')) {
        setTimeout(() => this.inputItem?.nativeElement?.focus(), 0);
      }
    }, 200);
  }

  private scanFailPopup() {
    this.playAudioError();
    Swal.fire({
      icon: 'error',
      title: 'บันทึกสินค้าไม่สำเร็จ',
      html: 'ITEM: ' + '<font color="red">' + this.input.ITEM_ID_BARCODE + '</font>' + ' กรุณายิงใหม่',
      showConfirmButton: false,
      timer: 2500
    });
  }

  private call(obs: Observable<any>): Promise<any> {
    return obs.pipe(timeout(15000)).toPromise();
  }

  // สแกน 1 ชิ้น (input.ITEM_ID_BARCODE) คืน true เมื่อนับเข้ากล่องสำเร็จ
  private async processScan(): Promise<boolean> {
    this.view = false;
    if (this.alertcancel) {
      this.playAudioError();

      clearInterval(this.interval);
      Swal.fire({
        icon: 'warning',
        title: 'ORDER ถูกยกเลิก',
        html : 'นำใบงานติดไปกับสินค้าเพื่อทำรับคืน',
        showConfirmButton: true,
        allowEnterKey: false,
        backdrop: false,
      }).then(() => {
       this.interval = setInterval(() => this.focusInput_item(), 2000);
      });
      return false;
    }

    if ((this.input.ORDER_TYPE == 'ONLINE' || this.input.ORDER_TYPE == 'OFFLINE' || this.input.ORDER_TYPE == 'CF_ORDER')) {

      const data: any = await this.call(this.dataService.matchItemInCon_ug(this.input));
      clearInterval(this.interval);
      if (data.status === 'error') {
        console.log(data)
        this.playAudioError();
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      if (data.status === 'notfound') {
        this.playAudioError();

        clearInterval(this.interval);

        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล',
          html: 'ITEM_ID: ' + '<font color="blue">' + this.input.ITEM_ID_BARCODE + '</font>' +
            ' ใน SHIPMENT_ID: ' + '<font color="blue">' + this.input.shipment_id + '</font>' + ' นี้',
          showConfirmButton: true,
          backdrop: false,
          confirmButtonText: 'ตกลง',
          allowEnterKey: false,
        }).then(() => {
          this.interval = setInterval(() => this.focusInput_item(), 2000);
        });
        return false;
      }
      if (data.status !== 'success') {
        this.scanFailPopup();
        return false;
      }

      this.res_matchItemInCon = data.data[0];
      if(this.res_matchItemInCon.ORDER_TYPE == "CANCEL"){
        this.playAudioError();

        clearInterval(this.interval);
        Swal.fire({
          icon: 'warning',
          title: 'รายการนี้ถูกยกเลิก',
          html : 'นำใบงานติดไปกับสินค้าเพื่อทำรับคืน',
          backdrop: false,
          showConfirmButton: true,
          confirmButtonText: 'ตกลง',
          allowEnterKey: false,
        }).then(() => {
          this.interval = setInterval(() => this.focusInput_item(), 2000);
        });
        return false;
      }
      this.input.ITEM_ID = this.res_matchItemInCon.ITEM_ID;
      this.input.QTY_REQUESTED = this.res_matchItemInCon.QTY_REQUESTED;
      this.input.QTY_PICK = this.res_matchItemInCon.QTY_PICK;
      return this.updateConQtyCheck();

    } else if (this.input.ORDER_TYPE == 'SORTER') {

      const data: any = await this.call(this.dataService.matchItemInConSorter(this.input));
      if (data.status === 'error') {
        console.log(data)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      if (data.status === 'notfound') {
        this.playAudioError();

        clearInterval(this.interval);
        Swal.fire({
          icon: 'warning',
          title: 'ไม่พบข้อมูล',
          html: 'ITEM_ID: ' + '<font color="blue">' + this.input.ITEM_ID_BARCODE + '</font>' +
            ' ใน CONTAINER_ID: ' + '<font color="blue">' + this.input.CONTAINER_ID + '</font>' + ' นี้',
          showConfirmButton: true,
          backdrop: false,
          confirmButtonText: 'ตกลง',
          allowEnterKey: false,
        }).then(() => {
        this.interval = setInterval(() => this.focusInput_item(), 2000);
        });
        return false;
      }
      if (data.status !== 'success') {
        this.scanFailPopup();
        return false;
      }

      this.res_matchItemInCon = data.data[0];

      this.input.ITEM_ID = this.res_matchItemInCon.ITEM_ID;
      this.input.QTY_REQUESTED = this.res_matchItemInCon.QTY_REQUESTED;
      this.input.QTY_PICK = this.res_matchItemInCon.QTY_PICK;
      return this.updateConQtyCheck();
    }
    return false;
  }

  private async updateConQtyCheck(): Promise<boolean> {
    // ตรวจ ว่า barcode_item นี้ qty_check มันถูกหรือยัง
    // ถ้าสแกนอันที่ถูกอยู่แล้ว ถามเขาว่า ต้องการเพิ่มข้อมูล item... อีก ....ชิ้น ใช่หรือไม่
    // ถ้าสแกนอันที่ผิด ซึ่งตรงกับที่เขากดปุ่มมา ก็ทำงาน อัพเดทเพิ่มตามปกติ

    if (this.input.ORDER_TYPE == 'ONLINE' || this.input.ORDER_TYPE == 'OFFLINE' || this.input.ORDER_TYPE == 'CF_ORDER') {
      const data: any = await this.call(this.dataService.checkEqualCon(this.input));
      if (data.status === 'error') {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      if (data.status !== 'success') {
        this.scanFailPopup();
        return false;
      }

      this.res_QTY_equal = data.data[0];
      this.input.check_QTY_PICK = data.data[0].QTY_PICK
      if (this.res_QTY_equal.QTY_equal == "equal") {
        this.playAudioError();

        clearInterval(this.interval);

        Swal.fire({
          icon: 'warning',
          title: 'ITEM เกินจำนวน',
          html: 'ITEM_ID: ' + '<font color="red">' + this.input.ITEM_ID + '</font>' +
            ' ใน CONTAINER_ID: ' + '<font color="red">' + this.input.CONTAINER_ID + '</font>',
          showConfirmButton: true,
          backdrop: false,
          confirmButtonText: 'ตกลง',
          allowEnterKey: false,
        }).then(() => {
          this.interval = setInterval(() => this.focusInput_item(), 2000);
          });
        return false;
      }
      if (this.res_QTY_equal.QTY_equal != 'not_equal') { return false; }

      if(this.Status_Print_Track == 'N'){
        this.btn.Box = true;
      }else{
        this.btn.Box = false;
      }
      this.btn.CFOrder = true;

      const box: any = await this.call(this.dataService.BOX_CONTROL_DETAIL(this.input));
      if (box.status !== 'success') {
        console.log(box);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }

      const upd: any = await this.call(this.dataService.updateConQtyCheck(this.input));
      if (upd.status !== 'success') {
        console.log(upd);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      this.playAudioOK();
      this.summaryConCheck()
      return true;

    } else {
      const data: any = await this.call(this.dataService.checkEqualConSorter(this.input));
      if (data.status === 'error') {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      if (data.status !== 'success') {
        this.scanFailPopup();
        return false;
      }

      this.res_QTY_equal = data.data[0];

      if (this.res_QTY_equal.QTY_equal == "equal") {
        this.playAudioError();

        clearInterval(this.interval);
        Swal.fire({
          icon: 'warning',
          title: 'ITEM เกินจำนวน',
          html: 'ITEM_ID: ' + '<font color="red">' + this.input.ITEM_ID + '</font>' +
            ' ใน CONTAINER_ID: ' + '<font color="red">' + this.input.CONTAINER_ID + '</font>',
          showConfirmButton: true,
          backdrop: false,
          confirmButtonText: 'ตกลง',
          allowEnterKey: false,
        }).then(() => {
          this.interval = setInterval(() => this.focusInput_item(), 2000);
        });
        return false;
      }
      if (this.res_QTY_equal.QTY_equal != 'not_equal') { return false; }

      this.btn.Box = true;
      this.btn.Re = true;

      const upd: any = await this.call(this.dataService.updateConQtyCheck_SORTER(this.input));
      if (upd.status !== 'success') {
        console.log(upd);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
        return false;
      }
      this.playAudioOK();
      this.summaryConCheck()
      return true;
    }
  }
  check_size() {

    //console.log(this.input)
    this.dataService.check_master_box(this.input).subscribe(res => {
      var data: any = res
      //console.log(data)
      if (!this.input.BOX_SIZE) {
        this.box.Errorhide = false
        this.box.Suchide = true
        this.box.des = 'ระบุขนาดกล่อง'
      } else {
        if (data.status === 'success') {
          this.box = data.data[0]
          this.input.CARTON_BOX_W = this.box.CARTON_BOX_W == undefined ? 0 : this.box.CARTON_BOX_W
          this.input.CARTON_BOX_L = this.box.CARTON_BOX_L  == undefined ? 0 : this.box.CARTON_BOX_L
          this.input.CARTON_BOX_H = this.box.CARTON_BOX_H == undefined ? 0 : this.box.CARTON_BOX_H
          this.input.CARTON_BOX_WEIGHT = this.box.CARTON_BOX_WEIGHT == undefined ? 0 : this.box.CARTON_BOX_WEIGHT
          //this.tracking_box();

          //console.log(this.input)
          if (this.box.ACTIVE == 'Y') {
            this.box.Errorhide = true
            this.box.Suchide = false
            // สแกนกล่องผ่าน master แล้วไปหน้า print ทันที ไม่ต้องกดบันทึก (VAS ต้องติ๊กก่อนสแกนกล่อง)
            this.tracking_box();
            
            //this.interval = setInterval(() => this.BtnTRACK.nativeElement.focus(), 0);
            //this.BtnTRACK.nativeElement.focus();

          } else {
            this.box.Errorhide = false
            this.box.Suchide = true
            this.box.des = 'งดใช้ขนาดกล่องนี้'

          }
        } else if (data.status === 'null') {
          this.box.Errorhide = false
          this.box.Suchide = true
          this.box.des = 'ไม่พบขนาดกล่องนี้'
        } else if (data.status === 'error') {
          console.log(data);
          this.box.Errorhide = false
          this.box.Suchide = true
          this.box.des = 'Error ติดต่อ ADMIN'
        }
      }

    })

  }

  tracking_box() {
    if (this.boxSubmitting) {
      return;
    }
    this.boxSubmitting = true;
    this.isLoading = true;
    this.box.btn = false
    let array = [...this.vasFormArray]; // copy กันเติม '' ลง vasFormArray ตัวจริง
    for (let i = 0; i < 9; i++) {
      array[array.length] = ''
      this.input.VAS_NAME_01 = array[0]
      this.input.VAS_NAME_02 = array[1]
      this.input.VAS_NAME_03 = array[2]
      this.input.VAS_NAME_04 = array[3]
      this.input.VAS_NAME_05 = array[4]
      this.input.VAS_NAME_06 = array[5]
      this.input.VAS_NAME_07 = array[6]
      this.input.VAS_NAME_08 = array[7]
      this.input.VAS_NAME_09 = array[8]
    }
    ////console.log(this.input)
    if(this.input.ORDER_TYPE == 'ONLINE'){
     this.dataService.UpdateCheckdate(this.input).subscribe(res => {
      var data: any = res
      console.log(data);
    })
    }
//console.log(this.input.TABLE_CHECK)
    this.busy = this.dataService.tracking_running(this.input).subscribe(res => {
      var data: any = res
      //console.log('1',data);
      if (data.status === 'error') {
        console.log(data);
        this.boxSubmitting = false;
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          html:data.member.originalError.info.message,
          showConfirmButton: false,
          timer: 2500
        });
        this.isLoading = false;
      } else if (data.status === 'success') {
        var a = Array();
        let array = {
          REF_INDEX: data.data[0].REF_INDEX,
          QTY: data.data[0].QTY,
          PO_NO: data.data[0].PO_NO,
          SELLER_NO: data.data[0].SELLER_NO,
          BOX_NO_ORDER: data.data[0].BOX_NO_ORDER,
          SHIPPING_NAME: this.input.SHIPPING_NAME,
          SHIPMENT_ID: data.data[0].PO_NO,
          TABLE_CHECK: this.input.TABLE_CHECK,
          BOX_SIZE: this.input.BOX_SIZE,
          TCHANNEL: this.input.TCHANNEL,
          COMPANY : this.input.COMPANY,
          ORDER_DATE : this.input.ORDER_DATE,
          BILL_NO_REF: data.data[0].BILL_NO_REF

        }
        a.push(array)
        this.dataprint = a
        //console.log(this.dataprint)
        jQuery(this.myModalBOX.nativeElement).modal('hide');
        this.pagePrint = false
        this.pagePrintTrack = false;
        this.pagePrintTrackAll = true;
        this.isLoading = false;
      

        
        if (this.input.OnclickCoverSheet == true) {
          this.coverSheet();
        } else {
          this.pagePrintCoverSheet = true;
        }

        setTimeout(() => { this.focusInput_item() }, 300)

      }
    })

  }

  async printTracking() {
    this.printTimeShow = this.timeService.getNow();   // เซ็ตเวลาก่อนพิมพ์
    await new Promise(f => setTimeout(f, 0));          // ให้ Angular render เวลาใหม่ลง DOM ก่อนสั่งพิมพ์
    await window.print();
    await new Promise(f => setTimeout(f, 1000));
    this.scanCon();
  }

  
  async Newscan() {
    await new Promise(f => setTimeout(f, 2000));
    this.scanCon();
  }

  ReprintTracking(i:any){


    this.busy = this.dataService.ReprintTracking(this.trackall[i]).subscribe(res => {
      var data: any = res
      //console.log(data);
      if (data.status === 'error') {
        console.log(data);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (data.status === 'success') {
        var a = Array();
        let array = {
          REF_INDEX: data.data[0].REF_INDEX,
          QTY: data.data[0].QTY,
          PO_NO: data.data[0].PO_NO,
          SELLER_NO: data.data[0].SELLER_NO,
          BOX_NO_ORDER: data.data[0].BOX_NO_ORDER,
          SHIPPING_NAME: this.input.SHIPPING_NAME,
          SHIPMENT_ID: data.data[0].PO_NO,
          TABLE_CHECK: data.data[0].TABLE_CHECK,
          BOX_SIZE: data.data[0].BOX_SIZE,
          TCHANNEL: this.input.TCHANNEL,
          MaxBox_NO : this.input.MaxBox_NO,
          COMPANY : this.input.COMPANY,
          ORDER_DATE : this.input.ORDER_DATE,
          BILL_NO_REF: data.data[0].BILL_NO_REF
        }
        a.push(array)
        this.dataprint = a
        //console.log(this.dataprint)
     
        this.pagePrint = false
        this.pagePrintTrack = false;
        this.pagePrintTrackAll = true;
        this.pagePrintCoverSheet = true;

      

      }
    })

  }

  ReprintTrackingALL(){

    this.busy = this.dataService.ReprintTrackingAll(this.input).subscribe(res => {
      var data: any = res
      //console.log(data);
      if (data.status === 'error') {
        console.log(data);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (data.status === 'success') {

        var a = Array();
        console.log(data.data.length)
        for (var i = 0;i < data.data.length; i++) {
          let array = {
            REF_INDEX: data.data[i].REF_INDEX,
            QTY: data.data[i].QTY,
            PO_NO: data.data[i].PO_NO,
            SELLER_NO: data.data[i].SELLER_NO,
            BOX_NO_ORDER: data.data[i].BOX_NO_ORDER,
            SHIPPING_NAME: this.input.SHIPPING_NAME,
            SHIPMENT_ID: data.data[i].PO_NO,
            TABLE_CHECK: data.data[i].TABLE_CHECK,
            BOX_SIZE: data.data[i].BOX_SIZE,
            TCHANNEL: this.input.TCHANNEL,
            MaxBox_NO : this.input.MaxBox_NO,
            COMPANY : this.input.COMPANY,
            ORDER_DATE : this.input.ORDER_DATE,
            BILL_NO_REF: data.data[i].BILL_NO_REF
          }
          a.push(array)
        }
        this.dataprint = a
        console.log(this.dataprint)
     
        this.pagePrint = false
        this.pagePrintTrackAll = false;
        this.pagePrintTrack = true;
        this.pagePrintCoverSheet = true;

        setTimeout(() => { this.printTracking(); }, 500)  
      

      }
    })

  }

  Excel(){
    
  }

  selectZone(){
    jQuery(this.myModalZonePrint.nativeElement).modal('show');
  }

  printcancel(){
    var a = Array();
    if(this.input.TABLE_CHECK == null || this.input.TABLE_CHECK == undefined){
      Swal.fire({
        icon: 'warning',
        title: 'ระบุหมายเลขโต๊ะเช็คไม่ได้ กรุณา login ใหม่อีกครั้ง',
        showConfirmButton: false,
        timer: 2500
      });
      return;
    }

    this.busy = this.dataService.pickcheck_print_ordercancel(this.input).subscribe(res => {
      var data: any = res
      if(data.status == "success"){
        jQuery(this.myModalZonePrint.nativeElement).modal('hide');

        for (var i = 0;i < 1; i++) {
          let array = {
            SHIPMENT_ID: this.input.shipment_id,
            SHIPPING_NAME: this.input.SHIPPING_NAME,
            TCHANNEL: this.input.TCHANNEL,
            SELLER_NO: this.input.SELLER_NO,
            COMPANY : this.input.COMPANY,
            ORDER_DATE : this.input.ORDER_DATE,
            Zone:this.input.Zone,
            Table:this.input.TABLE_CHECK,
            PRINT_DATE: this.timeService.getNow()

          }
          a.push(array)
        }
        this.dataprintcancel = a
        this.pagePrint = false
        this.pagePrintCancel = false;
        
        }
    });
  }

  onZoneSelected() {
    setTimeout(() => {
      if (this.okBtn) {
        this.okBtn.nativeElement.focus();
      }
    });
  }

  backScanitem() {
    this.pagePrint = true;
    this.pagePrintTrack = true;
    this.pagePrintTrackAll = true;
    this.pagePrintCoverSheet = true;
    this.input.OnclickCoverSheet = true;
    this.loadTracking();
    this.btn.Box = true;
    
    //console.log('ปิด re')
    
    this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
      var data: any = res
      this.input.tracksum_qty = data.data[0].TRACKSUM_QTY
      if (this.input.tracksum_qty == null){
        this.btn.Re = true;
      }
    })

    
    this.dataService.CheckCon_Orderconfirm(this.input).subscribe(res => {
      var data: any = res

      if (this.input.ORDER_TYPE == 'CF_ORDER') {
        this.input.STATUS_DATA = data.data[0].STATUS_DATA
        if (this.input.STATUS_DATA == 'N' && this.btn.Box == true) {
          this.btn.CFOrder = false;
        } else if (this.input.STATUS_DATA == 'N' && this.btn.Box == false) {
          this.btn.CFOrder = true;
        } else if (this.input.STATUS_DATA == 'S') {

          this.btn.CFOrder = true;
          this.btn.CoverSheet = false;
          this.btn.Printbill = false;
        }
      }
    })



  }

  coverSheet() { //// ใบปะกล่อง
    //console.log(this.input)
    this.input.OnclickCoverSheet = true;
    this.loadTracking();
    //console.log(this.input.MaxBox_NO)
    this.busy = this.dataService.tracksum_qty(this.input).subscribe(res => {
      var data: any = res;
      //console.log(data.data[0].TRACKSUM_QTY)
      if (data.data[0].TRACKSUM_QTY > '0') {
        Swal.fire({
          title: 'มีสินค้าที่ยังไม่ได้ปิดกล่อง',
          html: 'จำนวน: ' + '<font color="red">' + data.data[0].TRACKSUM_QTY + '</font>' + 'ชิ้น',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#3085d6',
          cancelButtonColor: '#d33',
          backdrop: false,
          confirmButtonText: 'ปิดกล่อง',
          cancelButtonText: 'ยกเลิก'
        }).then((result) => {
          if (result.value) {
            this.input.BOX_SIZE = ''
            this.boxSubmitting = false;
            jQuery(this.myModalBOX.nativeElement).modal('show');

            this.interval = setInterval(() => this.inputbox.nativeElement.focus(), 500);
            //this.inputbox.nativeElement.focus()
            //this.interval = setInterval(() => this.inputItem.nativeElement.focus(), 100000000);

            this.check_size();
          }
        })

      } else {

        this.isLoading = true; 

        this.dataService.updateCoverSheet(this.input).subscribe(res => {
          var data: any = res
          if (data.status === 'error') {
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
              showConfirmButton: false,
              timer: 2500
            });
          }
        });
        var a = Array();
        for (var i = 1; i <= this.input.MaxBox_NO; i++) {
          let array = {
            shipment_id: this.input.shipment_id,
            SELLER_NO: this.input.SELLER_NO,
            BILL_N8_BLH: this.input.BILL_N8_BLH,
            BILL_NO: this.input.BILL_NO,
            STORE_ADDRESS: this.input.STORE_ADDRESS,
            CORNER_ID_BLH: this.input.CORNER_ID_BLH,
            BILL_DATE: this.input.BILL_DATE,
            SITE_ID_BLH: this.input.SITE_ID_BLH,
            BATCH_CODE: this.input.BATCH_CODE,
            TRANSPORT_ID: this.input.TRANSPORT_ID,
            TRANSPORT_NAME: this.input.TRANSPORT_NAME,
            BRAND: this.input.BRAND,
            BRAND_NAME: this.input.BRAND_NAME,
            SHIPPING_NAME: this.input.SHIPPING_NAME,
            TCHANNEL: this.input.TCHANNEL,
            MESSAGE_1: this.input.MESSAGE_1,
            MESSAGE_2: this.input.MESSAGE_2,
            MESSAGE_3: this.input.MESSAGE_3

          }
          a.push(array)
        }
        this.dataprintCoverSheet = a
        //console.log(this.dataprintCoverSheet)
         this.PRINT_ITEM_LACK();

        this.isLoading = false; 
      }

    })



  }

  PRINT_ITEM_LACK() {
    //console.log('OFFLINE');
    this.dataService.summary_ITEM_LACK(this.input).subscribe(res => {
      //console.log(res.data[0].QTY_CHECK);
      //console.log(res);
      var data: any = res
      if (data.status === 'error') {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด กรุณาติดต่อ ADMIN!',
          showConfirmButton: false,
          timer: 2500
        });
      } else if (data.status === 'null') {
        this.pagePrintCoverSheet = false;
        this.pagePrintShear = true;
        this.pagePrint = false;

      } else if (data.status === 'success') {
        this.dataprint_LIST_ITEM = data.data;

        var a = Array();
        for (var i = 1; i <= 3; i++) { ////// ก๊อปปี้ 3 ชุด
          let array = {
            TO_DAY_SHOW: this.dataprint_LIST_ITEM[0].TO_DAY,
            BILL_N8_BLH: this.input.BILL_N8_BLH,
            BILL_DATE: this.input.BILL_DATE,
            SELLER_NO: this.input.SELLER_NO,
            CORNER_ID_BLH: this.input.CORNER_ID_BLH,
            SHIPPING_NAME: this.input.SHIPPING_NAME,
          }
          a.push(array)
        }
        this.dataLACK_H = a

        this.pagePrintCoverSheet = false;
        this.pagePrintShear = false;
        this.pagePrint = false;
      }
    })
  }


  print_Transfer_Slip() {


    window.open("http://10.0.152.46/ReportServer/Pages/ReportViewer.aspx?%2fReport+Project2%2fReport1&SHIPMENT_ID=" + this.input.shipment_id, "_blank");

    //   window.open("http://10.0.152.46/ReportServer/Pages/ReportViewer.aspx?%2freport+sorter+2%2fReport5_V2&PCPERIOD_NO=" + this.ROUTE_NO[i].PCPERIOD_NO, "_blank");

  }


  playAudioNice() {
    let audio = new Audio();
    //audio.src = "../../../assets/audio/nice.mp3";
    audio.src = "http://10.26.1.21/TSDC/assets/audio/nice.mp3";
    audio.load();
    audio.play();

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


    // var TableCheck = this.input.TABLE_CHECK.substring(1, 3) % 2

    // if (TableCheck == 1) {
    //   audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";
    // } else if (TableCheck == 0) {
    //   audio.src = "http://10.26.1.21/TSDC/assets/audio/OK3.mp3";
    // }

    var raw = String(this.input.TABLE_CHECK || "").trim();
    var match = raw.match(/\d+/);          // ดึงกลุ่มตัวเลขชุดแรก เช่น P22→"22", PE01→"01", PE44→"44"

    if (match) {
      var TableCheck = parseInt(match[0], 10) % 2;

      if (TableCheck === 1) {
        audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";    
      } else {
        audio.src = "http://10.26.1.21/TSDC/assets/audio/OK3.mp3";   
      }
    } else {
      audio.src = "http://10.26.1.21/TSDC/assets/audio/ok.mp3";
    }

    audio.load();
    audio.play();

  }

}
