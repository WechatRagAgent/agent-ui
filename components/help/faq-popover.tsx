'use client';

import {Button} from '@/components/ui/button';
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover';
import {Accordion, AccordionContent, AccordionItem, AccordionTrigger} from '@/components/ui/accordion';
import {HelpCircle} from 'lucide-react';
import {faqItems} from '@/lib/faq-data';

export function FaqPopover() {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                    <HelpCircle className="w-4 h-4 mr-2"/>
                    帮助
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" side="bottom" align="end">
                <div className="p-4 border-b">
                    <h3 className="font-semibold text-sm">常用问题</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                        点击问题查看详细解答
                    </p>
                </div>
                <div className="max-h-96 overflow-y-auto">
                    <Accordion type="single" collapsible className="w-full">
                        {faqItems.map((item) => (
                            <AccordionItem key={item.id} value={item.id} className="border-b-0 px-4">
                                <AccordionTrigger className="text-sm font-medium text-left py-3 hover:no-underline hover:text-primary">
                                    {item.question}
                                </AccordionTrigger>
                                <AccordionContent className="text-sm text-muted-foreground pb-3 leading-relaxed">
                                    {item.answer}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </PopoverContent>
        </Popover>
    );
}